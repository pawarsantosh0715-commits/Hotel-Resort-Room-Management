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
            SELECT r.*, rt.name AS room_type_name, rt.code AS room_type_code, rt.base_rate, rt.max_occupancy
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
            'INSERT INTO rooms (room_number, room_type_id, floor, status, notes)
             VALUES (:room_number, :room_type_id, :floor, :status, :notes)'
        );
        $stmt->execute([
            ':room_number' => trim((string) $data['room_number']),
            ':room_type_id' => (int) $data['room_type_id'],
            ':floor' => (int) ($data['floor'] ?? 1),
            ':status' => in_array($data['status'] ?? '', self::VALID_STATUSES, true) ? $data['status'] : 'available',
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
                   rt.base_rate,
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
            ORDER BY rt.base_rate ASC, r.floor ASC, r.room_number ASC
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

        $sql = <<<SQL
            SELECT CASE
                WHEN r.status = 'maintenance' THEN 0
                WHEN EXISTS (
                    SELECT 1
                    FROM reservations res
                    WHERE res.room_id = r.id
                      AND res.status IN ('pending', 'confirmed', 'checked_in')
                      AND (:exclude_id IS NULL OR res.id != :exclude_id)
                      AND res.check_in_date < :check_out
                      AND res.check_out_date > :check_in
                ) THEN 0
                ELSE 1
            END AS is_available
            FROM rooms r
            WHERE r.id = :room_id
        SQL;

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            ':room_id' => $roomId,
            ':exclude_id' => $excludeReservationId,
            ':check_in' => $inDate->format('Y-m-d'),
            ':check_out' => $outDate->format('Y-m-d'),
        ]);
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
                    rt.base_rate,
                    rt.max_occupancy,
                    rt.amenities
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
