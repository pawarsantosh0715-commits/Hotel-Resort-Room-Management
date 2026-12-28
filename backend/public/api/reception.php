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
use App\Models\Reservation;
use App\Models\Room;

function receptionJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $db = Database::getConnection();
    $reservationModel = new Reservation($db);
    $roomModel = new Room($db);

    if ($method === 'GET') {
        $allReservations = $reservationModel->all();
        $inHouse = array_values(array_filter(
            $allReservations,
            static fn(array $r): bool => $r['status'] === 'checked_in'
        ));
        $arrivals = array_values(array_filter(
            $allReservations,
            static fn(array $r): bool => $r['status'] === 'confirmed'
        ));

        receptionJson(200, [
            'live_occupancy' => $reservationModel->getLiveOccupancySummary(),
            'arrivals_confirmed' => $arrivals,
            'in_house_checked_in' => $inHouse,
            'rooms' => $roomModel->all(),
        ]);
    }

    if ($method === 'POST' || $method === 'PATCH') {
        $raw = file_get_contents('php://input');
        $payload = $_POST;
        if ($raw !== false && trim($raw) !== '') {
            $decoded = json_decode($raw, true);
            if (!is_array($decoded)) {
                receptionJson(400, ['error' => 'Invalid JSON request body.']);
            }
            $payload = $decoded;
        }

        $action = strtolower(trim((string) ($payload['action'] ?? '')));
        if ($action === 'mark_room_available' || $action === 'set_room_status') {
            $roomId = (int) ($payload['room_id'] ?? 0);
            if ($roomId <= 0) {
                receptionJson(400, ['error' => 'room_id is required.']);
            }
            $nextStatus = $action === 'mark_room_available'
                ? 'available'
                : strtolower(trim((string) ($payload['status'] ?? 'available')));
            $roomModel->updateStatus($roomId, $nextStatus);
            receptionJson(200, [
                'room_id' => $roomId,
                'status' => $nextStatus,
                'live_occupancy' => $reservationModel->getLiveOccupancySummary(),
            ]);
        }

        $targetStatus = match ($action) {
            'confirm' => 'confirmed',
            'check_in', 'checkin' => 'checked_in',
            'check_out', 'checkout' => 'checked_out',
            'cancel' => 'cancelled',
            default => throw new InvalidArgumentException(
                'Invalid action. Allowed: confirm, check_in, check_out, cancel, mark_room_available.'
            ),
        };

        $resId = isset($payload['reservation_id']) ? (int) $payload['reservation_id'] : null;
        $ref = isset($payload['booking_reference']) ? (string) $payload['booking_reference'] : null;
        $markAvailable = !empty($payload['mark_room_available']);

        $result = $reservationModel->transitionStatus($resId, $ref, $targetStatus, $markAvailable);
        $result['live_occupancy'] = $reservationModel->getLiveOccupancySummary();

        receptionJson(200, $result);
    }

    receptionJson(405, ['error' => 'Method not allowed. Use GET, POST, or PATCH.']);
} catch (InvalidArgumentException $e) {
    receptionJson(400, ['error' => $e->getMessage()]);
} catch (RuntimeException $e) {
    $code = in_array($e->getCode(), [404, 409], true) ? $e->getCode() : 500;
    receptionJson($code, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    receptionJson(500, ['error' => 'Internal server error: ' . $e->getMessage()]);
}
