<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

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
use App\Models\Reservation;

function respondJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $db = Database::getConnection();
    $reservationModel = new Reservation($db);

    if ($method === 'GET') {
        $rows = $reservationModel->all();
        if (!empty($_GET['booking_reference'])) {
            $ref = strtoupper(trim((string) $_GET['booking_reference']));
            $rows = array_values(array_filter(
                $rows,
                static fn(array $r): bool => strtoupper((string) $r['booking_reference']) === $ref
            ));
            if ($rows === []) {
                respondJson(404, ['error' => "Reservation {$ref} not found."]);
            }
            respondJson(200, ['reservation' => $rows[0]]);
        }
        respondJson(200, ['reservations' => $rows]);
    }

    if ($method === 'POST') {
        $raw = file_get_contents('php://input');
        $payload = $_POST;
        if ($raw !== false && trim($raw) !== '') {
            $decoded = json_decode($raw, true);
            if (!is_array($decoded)) {
                respondJson(400, ['error' => 'Invalid JSON request body.']);
            }
            $payload = $decoded;
        }

        $booking = $reservationModel->createAtomic($payload);
        respondJson(201, $booking);
    }

    respondJson(405, ['error' => 'Method not allowed. Use GET or POST.']);
} catch (InvalidArgumentException $e) {
    respondJson(400, ['error' => $e->getMessage()]);
} catch (RuntimeException $e) {
    $code = $e->getCode() === 409 ? 409 : 500;
    respondJson($code, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    respondJson(500, ['error' => 'Internal server error: ' . $e->getMessage()]);
}
