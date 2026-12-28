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
use App\Models\Analytics;

function analyticsJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET') {
    analyticsJson(405, ['error' => 'Method not allowed. Use GET.']);
}

try {
    $db = Database::getConnection();
    $analytics = new Analytics($db);

    $endDate = trim((string) ($_GET['end_date'] ?? date('Y-m-d')));
    $startDate = trim((string) ($_GET['start_date'] ?? date('Y-m-d', strtotime($endDate . ' -13 days'))));
    $report = strtolower(trim((string) ($_GET['report'] ?? 'all')));

    [$validStart, $validEnd, $numDays] = $analytics->validateDateRange($startDate, $endDate);

    $response = [
        'period' => [
            'start_date' => $validStart,
            'end_date' => $validEnd,
            'days' => $numDays,
        ],
    ];

    if ($report === 'all' || $report === 'summary') {
        $response['summary'] = $analytics->getSummary($validStart, $validEnd);
    }
    if ($report === 'all' || $report === 'daily') {
        $response['daily_occupancy_revpar'] = $analytics->getDailyOccupancyAndRevpar($validStart, $validEnd);
    }
    if ($report === 'all' || $report === 'category') {
        $response['category_revenue'] = $analytics->getCategoryWiseRevenue($validStart, $validEnd);
    }

    if (!in_array($report, ['all', 'summary', 'daily', 'category'], true)) {
        throw new InvalidArgumentException('Invalid report parameter. Allowed: all, summary, daily, category.');
    }

    analyticsJson(200, $response);
} catch (InvalidArgumentException $e) {
    analyticsJson(400, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    analyticsJson(500, ['error' => 'Internal server error: ' . $e->getMessage()]);
}
