<?php

declare(strict_types=1);

namespace App\Models;

use PDO;

final class RoomType
{
    public function __construct(private readonly PDO $db)
    {
    }

    public function all(): array
    {
        $sql = <<<SQL
            SELECT rt.*,
                   COUNT(r.id) AS total_rooms,
                   SUM(CASE WHEN r.status = 'available' THEN 1 ELSE 0 END) AS available_rooms
            FROM room_types rt
            LEFT JOIN rooms r ON r.room_type_id = rt.id
            GROUP BY rt.id
            ORDER BY rt.base_rate ASC
        SQL;
        return $this->db->query($sql)->fetchAll();
    }

    public function create(array $data): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO room_types (code, name, description, base_rate, max_occupancy, amenities)
             VALUES (:code, :name, :description, :base_rate, :max_occupancy, :amenities)'
        );
        $stmt->execute([
            ':code' => strtoupper(trim((string) $data['code'])),
            ':name' => trim((string) $data['name']),
            ':description' => trim((string) ($data['description'] ?? '')),
            ':base_rate' => (float) $data['base_rate'],
            ':max_occupancy' => (int) $data['max_occupancy'],
            ':amenities' => $this->normalizeAmenities((string) ($data['amenities'] ?? '')),
        ]);
        return (int) $this->db->lastInsertId();
    }

    private function normalizeAmenities(string $raw): string
    {
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return '[]';
        }
        if (str_starts_with($trimmed, '[')) {
            return $trimmed;
        }
        $items = array_values(array_filter(array_map('trim', explode(',', $trimmed))));
        return json_encode($items, JSON_THROW_ON_ERROR);
    }
}
