<?php

declare(strict_types=1);

namespace App\Models;

use PDO;

final class Guest
{
    public const VALID_ID_TYPES = ['passport', 'national_id', 'drivers_license'];

    public function __construct(private readonly PDO $db)
    {
    }

    public function all(): array
    {
        $sql = <<<SQL
            SELECT g.*, COUNT(res.id) AS reservation_count
            FROM guests g
            LEFT JOIN reservations res ON res.guest_id = g.id
            GROUP BY g.id
            ORDER BY g.vip_status DESC, g.last_name ASC, g.first_name ASC
        SQL;
        return $this->db->query($sql)->fetchAll();
    }

    public function create(array $data): int
    {
        $idType = in_array($data['id_type'] ?? '', self::VALID_ID_TYPES, true)
            ? $data['id_type']
            : 'passport';

        $stmt = $this->db->prepare(
            'INSERT INTO guests (first_name, last_name, email, phone, id_type, id_number, address, vip_status)
             VALUES (:first_name, :last_name, :email, :phone, :id_type, :id_number, :address, :vip_status)'
        );
        $stmt->execute([
            ':first_name' => trim((string) $data['first_name']),
            ':last_name' => trim((string) $data['last_name']),
            ':email' => strtolower(trim((string) $data['email'])),
            ':phone' => trim((string) $data['phone']),
            ':id_type' => $idType,
            ':id_number' => trim((string) $data['id_number']),
            ':address' => trim((string) ($data['address'] ?? '')),
            ':vip_status' => !empty($data['vip_status']) ? 1 : 0,
        ]);
        return (int) $this->db->lastInsertId();
    }
}
