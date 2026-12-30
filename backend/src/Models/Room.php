<?php

declare(strict_types=1);

namespace App\Models;

use DateTimeImmutable;
use InvalidArgumentException;
use PDO;

final class Room
{
    public const VALID_STATUSES = ['available', 'occupied', 'cleaning', 'maintenance'];

    public function __construct(private readonly PDO $db)
    {
    }

    public function all(?string $statusFilter = null): array
    {
        $sql = <<<SQL
            SELECT r.*,
                   rt.name AS room_type_name,
                   rt.code AS room_type_code,
                   rt.description AS room_type_description,
                   COALESCE(r.custom_amenities, rt.amenities) AS amenities,
                   COALESCE(r.custom_rate, rt.base_rate) AS base_rate,
                   rt.max_occupancy,
                   (
                       SELECT g.first_name || ' ' || g.last_name
                       FROM reservations res
                       INNER JOIN guests g ON g.id = res.guest_id
                       WHERE res.room_id = r.id AND res.status IN ('checked_in', 'confirmed')
                       ORDER BY res.id DESC
                       LIMIT 1
                   ) AS guest_name
            FROM rooms r
            INNER JOIN room_types rt ON rt.id = r.room_type_id
        SQL;
        $params = [];
        if ($statusFilter !== null && in_array($statusFilter, self::VALID_STATUSES, true)) {
            $sql .= ' WHERE r.status = :status';
            $params[':status'] = $statusFilter;
        }
        $sql .= ' ORDER BY r.floor ASC, r.room_number ASC';

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function create(array $data): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO rooms (room_number, room_type_id, floor, status, custom_rate, custom_amenities, notes)
             VALUES (:room_number, :room_type_id, :floor, :status, :custom_rate, :custom_amenities, :notes)'
        );
        $stmt->execute([
            ':room_number' => trim((string) $data['room_number']),
            ':room_type_id' => (int) $data['room_type_id'],
            ':floor' => (int) ($data['floor'] ?? 1),
            ':status' => in_array($data['status'] ?? '', self::VALID_STATUSES, true) ? $data['status'] : 'available',
            ':custom_rate' => isset($data['custom_rate']) && $data['custom_rate'] !== '' ? (float) $data['custom_rate'] : null,
            ':custom_amenities' => isset($data['custom_amenities']) ? (string) $data['custom_amenities'] : null,
            ':notes' => trim((string) ($data['notes'] ?? '')),
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function updateStatus(int $roomId, string $status): void
    {
        if (!in_array($status, self::VALID_STATUSES, true)) {
            throw new InvalidArgumentException("Invalid room status: {$status}");
        }
        $stmt = $this->db->prepare(
            'UPDATE rooms SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
        );
        $stmt->execute([':status' => $status, ':id' => $roomId]);
    }

    public function updateTariff(int $roomId, float $newRate): array
    {
        if ($newRate < 0) {
            throw new InvalidArgumentException('Nightly tariff must be non-negative.');
        }

        $stmt = $this->db->prepare('SELECT room_type_id FROM rooms WHERE id = :id');
        $stmt->execute([':id' => $roomId]);
        $roomTypeId = (int) $stmt->fetchColumn();
        if ($roomTypeId <= 0) {
            throw new InvalidArgumentException("Room {$roomId} not found.");
        }

        $upd = $this->db->prepare(
            'UPDATE rooms SET custom_rate = :rate, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
        );
        $upd->execute([':rate' => round($newRate, 2), ':id' => $roomId]);

        return $this->findDetails($roomId) ?? [];
    }

    public function toggleHousekeeping(int $roomId, ?string $targetStatus = null): array
    {
        $stmt = $this->db->prepare('SELECT id, room_number, status FROM rooms WHERE id = :id');
        $stmt->execute([':id' => $roomId]);
        $room = $stmt->fetch();
        if (!$room) {
            throw new InvalidArgumentException("Room {$roomId} not found.");
        }

        $current = (string) $room['status'];
        if ($targetStatus !== null && $targetStatus !== '') {
            $next = strtolower(trim($targetStatus));
        } else {
            $next = $current === 'cleaning' ? 'available' : 'cleaning';
        }

        $this->updateStatus($roomId, $next);

        return [
            'id' => (int) $room['id'],
            'room_number' => $room['room_number'],
            'previous_status' => $current,
            'status' => $next,
        ];
    }

    public function getStatusSummary(): array
    {
        $rows = $this->db->query(
            'SELECT status, COUNT(*) AS cnt FROM rooms GROUP BY status'
        )->fetchAll();

        $summary = [
            'available' => 0,
            'occupied' => 0,
            'cleaning' => 0,
            'maintenance' => 0,
            'total' => 0,
        ];
        foreach ($rows as $row) {
            $st = (string) $row['status'];
            $cnt = (int) $row['cnt'];
            if (array_key_exists($st, $summary)) {
                $summary[$st] = $cnt;
            }
            $summary['total'] += $cnt;
        }
        return $summary;
    }

    /**
     * Returns all rooms not under maintenance and without overlapping active reservations
     * in the half-open interval [checkIn, checkOut).
     */
    public function findAvailable(
        string $checkIn,
        string $checkOut,
        ?int $roomTypeId = null,
        int $minGuests = 1
    ): array {
        $inDate = new DateTimeImmutable($checkIn);
        $outDate = new DateTimeImmutable($checkOut);
        if ($outDate <= $inDate) {
            throw new InvalidArgumentException('Check-out date must be after check-in date.');
        }

        $sql = <<<SQL
            SELECT r.*,
                   rt.name AS room_type_name,
                   rt.code AS room_type_code,
                   rt.description AS room_type_description,
                   COALESCE(r.custom_amenities, rt.amenities) AS amenities,
                   COALESCE(r.custom_rate, rt.base_rate) AS base_rate,
                   rt.max_occupancy
            FROM rooms r
            INNER JOIN room_types rt ON rt.id = r.room_type_id
            WHERE r.status != 'maintenance'
              AND rt.max_occupancy >= :min_guests
        SQL;

        $params = [
            ':min_guests' => max(1, $minGuests),
            ':check_in' => $inDate->format('Y-m-d'),
            ':check_out' => $outDate->format('Y-m-d'),
        ];

        if ($roomTypeId !== null && $roomTypeId > 0) {
            $sql .= ' AND r.room_type_id = :room_type_id';
            $params[':room_type_id'] = $roomTypeId;
        }

        $sql .= <<<SQL
              AND NOT EXISTS (
                  SELECT 1
                  FROM reservations res
                  WHERE res.room_id = r.id
                    AND res.status IN ('pending', 'confirmed', 'checked_in')
                    AND res.check_in_date < :check_out
                    AND res.check_out_date > :check_in
              )
            ORDER BY COALESCE(r.custom_rate, rt.base_rate) ASC, r.floor ASC, r.room_number ASC
        SQL;

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * Checks whether a single room is available for [checkIn, checkOut).
     */
    public function isAvailable(
        int $roomId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): bool {
        $inDate = new DateTimeImmutable($checkIn);
        $outDate = new DateTimeImmutable($checkOut);
        if ($outDate <= $inDate) {
            return false;
        }

        $excludeClause = $excludeReservationId !== null ? 'AND res.id != :exclude_id' : '';
        $sql = <<<SQL
            SELECT CASE
                WHEN r.status = 'maintenance' THEN 0
                WHEN EXISTS (
                    SELECT 1
                    FROM reservations res
                    WHERE res.room_id = r.id
                      AND res.status IN ('pending', 'confirmed', 'checked_in')
                      {$excludeClause}
                      AND res.check_in_date < :check_out
                      AND res.check_out_date > :check_in
                ) THEN 0
                ELSE 1
            END AS is_available
            FROM rooms r
            WHERE r.id = :room_id
        SQL;

        $params = [
            ':room_id' => $roomId,
            ':check_in' => $inDate->format('Y-m-d'),
            ':check_out' => $outDate->format('Y-m-d'),
        ];
        if ($excludeReservationId !== null) {
            $params[':exclude_id'] = $excludeReservationId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return (bool) $stmt->fetchColumn();
    }

    /**
     * Fetches full room metadata, room type details, parsed amenities, and ordered photos.
     */
    public function findDetails(int $roomId): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT r.*,
                    rt.code AS room_type_code,
                    rt.name AS room_type_name,
                    rt.description AS room_type_description,
                    COALESCE(r.custom_rate, rt.base_rate) AS base_rate,
                    rt.max_occupancy,
                    COALESCE(r.custom_amenities, rt.amenities) AS amenities
             FROM rooms r
             INNER JOIN room_types rt ON rt.id = r.room_type_id
             WHERE r.id = :id'
        );
        $stmt->execute([':id' => $roomId]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $photoStmt = $this->db->prepare(
            'SELECT id, url, caption, sort_order, is_primary
             FROM room_photos
             WHERE room_type_id = :type_id
             ORDER BY is_primary DESC, sort_order ASC, id ASC'
        );
        $photoStmt->execute([':type_id' => (int) $row['room_type_id']]);
        $photos = array_map(static fn(array $p): array => [
            'id' => (int) $p['id'],
            'url' => $p['url'],
            'caption' => $p['caption'],
            'is_primary' => (bool) $p['is_primary'],
        ], $photoStmt->fetchAll());

        $decodedAmenities = json_decode((string) ($row['amenities'] ?? '[]'), true);
        if (!is_array($decodedAmenities)) {
            $decodedAmenities = [];
        }

        return [
            'room' => [
                'id' => (int) $row['id'],
                'room_number' => $row['room_number'],
                'floor' => (int) $row['floor'],
                'status' => $row['status'],
                'notes' => $row['notes'],
            ],
            'room_type' => [
                'id' => (int) $row['room_type_id'],
                'code' => $row['room_type_code'],
                'name' => $row['room_type_name'],
                'description' => $row['room_type_description'],
                'base_rate' => (float) $row['base_rate'],
                'max_occupancy' => (int) $row['max_occupancy'],
            ],
            'amenities' => $decodedAmenities,
            'photos' => $photos,
        ];
    }
}
