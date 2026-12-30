<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

spl_autoload_register(function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $file = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR
        . str_replace('\\', DIRECTORY_SEPARATOR, $relative) . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use App\Database;
use App\Models\Room;

function roomsJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

function resolveOrCreateRoomType(PDO $db, string $name, float $rate, int $maxOccupancy): int
{
    $stmt = $db->prepare('SELECT id FROM room_types WHERE LOWER(name) = LOWER(:name) LIMIT 1');
    $stmt->execute([':name' => $name]);
    $existingId = $stmt->fetchColumn();
    if ($existingId) {
        return (int) $existingId;
    }

    $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', substr($name, 0, 8)) ?: 'ROOM') . '-' . random_int(10, 99);
    $insert = $db->prepare(
        'INSERT INTO room_types (code, name, description, base_rate, max_occupancy, amenities)
         VALUES (:code, :name, :desc, :rate, :occ, :amenities)'
    );
    $insert->execute([
        ':code' => $code,
        ':name' => $name,
        ':desc' => 'Curated resort accommodation.',
        ':rate' => max(0, $rate),
        ':occ' => max(1, $maxOccupancy),
        ':amenities' => json_encode(['Wi-Fi', 'AC', 'Breakfast']),
    ]);
    return (int) $db->lastInsertId();
}

try {
    $db = Database::getConnection();
    $roomModel = new Room($db);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $checkIn = isset($_GET['check_in']) ? trim((string) $_GET['check_in']) : '';
        $checkOut = isset($_GET['check_out']) ? trim((string) $_GET['check_out']) : '';
        if ($checkIn !== '' && $checkOut !== '') {
            $guests = max(1, (int) ($_GET['guests'] ?? 1));
            $roomTypeId = isset($_GET['room_type_id']) && (int) $_GET['room_type_id'] > 0
                ? (int) $_GET['room_type_id']
                : null;
            $available = $roomModel->findAvailable($checkIn, $checkOut, $roomTypeId, $guests);
            roomsJson(200, [
                'summary' => $roomModel->getStatusSummary(),
                'rooms' => $available,
                'availability_filter' => [
                    'check_in' => $checkIn,
                    'check_out' => $checkOut,
                    'guests' => $guests,
                ],
            ]);
        }

        $statusFilter = isset($_GET['status']) ? strtolower(trim((string) $_GET['status'])) : null;
        roomsJson(200, [
            'summary' => $roomModel->getStatusSummary(),
            'rooms' => $roomModel->all($statusFilter ?: null),
        ]);
    }

    $raw = file_get_contents('php://input');
    $payload = $_POST;
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            roomsJson(400, ['error' => 'Invalid JSON request body.']);
        }
        $payload = $decoded;
    }

    if ($method === 'POST') {
        $roomNumber = trim((string) ($payload['room_number'] ?? $payload['number'] ?? ''));
        $roomName = trim((string) ($payload['name'] ?? 'Resort Suite'));
        $floor = max(1, (int) ($payload['floor'] ?? 1));
        $tariff = (float) ($payload['tariff'] ?? $payload['base_rate'] ?? 8500);
        $maxOccupancy = max(1, (int) ($payload['maxOccupancy'] ?? $payload['max_occupancy'] ?? 2));
        $status = strtolower(trim((string) ($payload['status'] ?? 'available')));
        if (!in_array($status, Room::VALID_STATUSES, true)) {
            $status = 'available';
        }

        if ($roomNumber === '') {
            roomsJson(400, ['error' => 'room_number is required.']);
        }

        $roomTypeId = resolveOrCreateRoomType($db, $roomName, $tariff, $maxOccupancy);
        $newId = $roomModel->create([
            'room_number' => $roomNumber,
            'room_type_id' => $roomTypeId,
            'floor' => $floor,
            'status' => $status,
            'notes' => trim((string) ($payload['description'] ?? $payload['notes'] ?? '')),
        ]);

        roomsJson(201, ['id' => $newId, 'room_number' => $roomNumber, 'status' => $status]);
    }

    if ($method === 'PATCH' || $method === 'PUT') {
        $id = (int) ($payload['id'] ?? $payload['room_id'] ?? $payload['backendId'] ?? 0);
        $roomNumber = trim((string) ($payload['room_number'] ?? $payload['number'] ?? ''));
        if ($id <= 0 && $roomNumber !== '') {
            $find = $db->prepare('SELECT id FROM rooms WHERE room_number = :num LIMIT 1');
            $find->execute([':num' => $roomNumber]);
            $id = (int) $find->fetchColumn();
        }
        if ($id <= 0) {
            roomsJson(400, ['error' => 'Valid room id or room_number is required for update.']);
        }

        $action = strtolower(trim((string) ($payload['action'] ?? '')));
        if ($action === 'update_tariff') {
            $rate = (float) ($payload['tariff'] ?? $payload['base_rate'] ?? -1);
            $updated = $roomModel->updateTariff($id, $rate);
            roomsJson(200, ['updated' => $updated, 'summary' => $roomModel->getStatusSummary()]);
        }

        if ($action === 'toggle_housekeeping') {
            $targetStatus = isset($payload['status']) ? (string) $payload['status'] : null;
            $toggled = $roomModel->toggleHousekeeping($id, $targetStatus);
            roomsJson(200, ['housekeeping' => $toggled, 'summary' => $roomModel->getStatusSummary()]);
        }

        $status = strtolower(trim((string) ($payload['status'] ?? 'available')));
        if (!in_array($status, Room::VALID_STATUSES, true)) {
            $status = 'available';
        }

        $roomName = trim((string) ($payload['name'] ?? ''));
        $tariff = isset($payload['tariff']) ? (float) $payload['tariff'] : (isset($payload['base_rate']) ? (float) $payload['base_rate'] : null);
        $maxOccupancy = isset($payload['maxOccupancy']) ? (int) $payload['maxOccupancy'] : (isset($payload['max_occupancy']) ? (int) $payload['max_occupancy'] : null);

        if ($roomName !== '' && $tariff !== null) {
            $roomTypeId = resolveOrCreateRoomType($db, $roomName, $tariff, $maxOccupancy ?? 2);
            $stmt = $db->prepare(
                'UPDATE rooms SET room_number = :num, room_type_id = :rt, floor = :floor, status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
            );
            $stmt->execute([
                ':num' => $roomNumber,
                ':rt' => $roomTypeId,
                ':floor' => max(1, (int) ($payload['floor'] ?? 1)),
                ':status' => $status,
                ':id' => $id,
            ]);
            $roomModel->updateTariff($id, $tariff);
        } elseif ($tariff !== null) {
            $roomModel->updateTariff($id, $tariff);
            if (!empty($payload['status'])) {
                $roomModel->updateStatus($id, $status);
            }
        } else {
            $roomModel->updateStatus($id, $status);
        }

        roomsJson(200, ['id' => $id, 'status' => $status, 'summary' => $roomModel->getStatusSummary()]);
    }

    if ($method === 'DELETE') {
        $id = (int) ($payload['id'] ?? $_GET['id'] ?? 0);
        $roomNumber = trim((string) ($payload['room_number'] ?? $_GET['room_number'] ?? ''));
        if ($id <= 0 && $roomNumber !== '') {
            $find = $db->prepare('SELECT id FROM rooms WHERE room_number = :num LIMIT 1');
            $find->execute([':num' => $roomNumber]);
            $id = (int) $find->fetchColumn();
        }
        if ($id <= 0) {
            roomsJson(400, ['error' => 'Valid room id is required for delete.']);
        }

        $stmt = $db->prepare('DELETE FROM rooms WHERE id = :id');
        $stmt->execute([':id' => $id]);
        roomsJson(200, ['deleted_id' => $id]);
    }

    roomsJson(405, ['error' => 'Method not allowed.']);
} catch (Throwable $e) {
    $code = str_contains(strtolower($e->getMessage()), 'constraint') ? 409 : 500;
    roomsJson($code, ['error' => $e->getMessage()]);
}
