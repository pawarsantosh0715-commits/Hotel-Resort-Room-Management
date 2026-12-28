<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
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

function hkJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

try {
    $db = Database::getConnection();
    $roomModel = new Room($db);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $all = $roomModel->all();
        $needsCleaning = array_values(array_filter($all, static fn(array $r): bool => $r['status'] === 'cleaning'));
        $maintenance = array_values(array_filter($all, static fn(array $r): bool => $r['status'] === 'maintenance'));

        hkJson(200, [
            'summary' => $roomModel->getStatusSummary(),
            'needs_cleaning' => $needsCleaning,
            'maintenance' => $maintenance,
            'rooms' => $all,
        ]);
    }

    if ($method === 'POST' || $method === 'PATCH') {
        $raw = file_get_contents('php://input');
        $payload = $_POST;
        if ($raw !== false && trim($raw) !== '') {
            $decoded = json_decode($raw, true);
            if (!is_array($decoded)) {
                hkJson(400, ['error' => 'Invalid JSON request body.']);
            }
            $payload = $decoded;
        }

        $roomId = (int) ($payload['room_id'] ?? $payload['id'] ?? 0);
        if ($roomId <= 0 && !empty($payload['room_number'])) {
            $find = $db->prepare('SELECT id FROM rooms WHERE room_number = :num LIMIT 1');
            $find->execute([':num' => trim((string) $payload['room_number'])]);
            $roomId = (int) $find->fetchColumn();
        }
        if ($roomId <= 0) {
            hkJson(400, ['error' => 'room_id or room_number is required.']);
        }

        $targetStatus = isset($payload['status']) ? (string) $payload['status'] : null;
        $result = $roomModel->toggleHousekeeping($roomId, $targetStatus);

        hkJson(200, [
            'housekeeping' => $result,
            'summary' => $roomModel->getStatusSummary(),
        ]);
    }

    hkJson(405, ['error' => 'Method not allowed. Use GET, POST, or PATCH.']);
} catch (InvalidArgumentException $e) {
    hkJson(400, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    hkJson(500, ['error' => 'Housekeeping error: ' . $e->getMessage()]);
}
