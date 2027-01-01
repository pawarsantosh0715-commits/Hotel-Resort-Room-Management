<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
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

try {
    $raw = file_get_contents('php://input');
    $data = [];
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $data = $decoded;
        }
    }

    $roomId = trim((string) ($data['room_id'] ?? ''));
    $roomNumber = trim((string) ($data['room_number'] ?? ''));
    $roomName = trim((string) ($data['room_name'] ?? ''));
    $email = trim((string) ($data['email'] ?? ''));

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Valid email address is required.',
        ]);
        exit;
    }

    $db = Database::getConnection();
    $stmt = $db->prepare(
        'INSERT INTO room_notifications (room_id, room_number, room_name, email)
         VALUES (:room_id, :room_number, :room_name, :email)'
    );
    $stmt->execute([
        ':room_id' => $roomId,
        ':room_number' => $roomNumber,
        ':room_name' => $roomName,
        ':email' => $email,
    ]);

    echo json_encode([
        'success' => true,
        'id' => (int) $db->lastInsertId(),
        'message' => 'Notification request saved.',
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
    ]);
}