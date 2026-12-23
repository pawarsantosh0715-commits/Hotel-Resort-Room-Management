<?php

declare(strict_types=1);

namespace App\Models;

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
            throw new \InvalidArgumentException("Invalid room status: {$status}");
        }
        $stmt = $this->db->prepare(
            'UPDATE rooms SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
        );
        $stmt->execute([':status' => $status, ':id' => $roomId]);
    }
}
