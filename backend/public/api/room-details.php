<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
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
use App\Services\TariffCalculator;

function jsonError(int $statusCode, string $message): never
{
    http_response_code($statusCode);
    echo json_encode(['error' => $message], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonError(405, 'Method not allowed. Use GET.');
}

$roomId = isset($_GET['room_id']) ? (int) $_GET['room_id'] : 0;
if ($roomId <= 0) {
    jsonError(400, 'Missing or invalid required query parameter: room_id');
}

$checkIn = (string) ($_GET['check_in'] ?? date('Y-m-d'));
$checkOut = (string) ($_GET['check_out'] ?? date('Y-m-d', strtotime('+2 days')));
$guests = max(1, (int) ($_GET['guests'] ?? 1));
$mealPlan = (string) ($_GET['meal_plan'] ?? 'EP');

try {
    $db = Database::getConnection();
    $roomModel = new Room($db);
    $details = $roomModel->findDetails($roomId);

    if ($details === null) {
        jsonError(404, "Room {$roomId} not found.");
    }

    if ($guests > $details['room_type']['max_occupancy']) {
        jsonError(400, "Requested guests ({$guests}) exceeds room max_occupancy ({$details['room_type']['max_occupancy']}).");
    }

    $calculator = new TariffCalculator();
    $tariff = $calculator->calculate(
        $details['room_type']['base_rate'],
        $checkIn,
        $checkOut,
        $guests,
        $mealPlan
    );

    $details['room']['is_available'] = $roomModel->isAvailable($roomId, $checkIn, $checkOut);
    $details['tariff'] = $tariff;

    http_response_code(200);
    echo json_encode($details, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
} catch (InvalidArgumentException $e) {
    jsonError(400, $e->getMessage());
} catch (Throwable $e) {
    jsonError(500, 'Internal server error: ' . $e->getMessage());
}
