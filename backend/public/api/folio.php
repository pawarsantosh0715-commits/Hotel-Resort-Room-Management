<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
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
use App\Models\RoomBill;

function folioJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

try {
    $db = Database::getConnection();
    $billModel = new RoomBill($db);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $resId = isset($_GET['reservation_id']) ? (int) $_GET['reservation_id'] : null;
        $ref = isset($_GET['booking_reference']) ? (string) $_GET['booking_reference'] : null;
        $invoice = $billModel->getFolioInvoice($resId, $ref);
        folioJson(200, $invoice);
    }

    $raw = file_get_contents('php://input');
    $payload = $_POST;
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            folioJson(400, ['error' => 'Invalid JSON request body.']);
        }
        $payload = $decoded;
    }

    if ($method === 'POST') {
        $action = strtolower(trim((string) ($payload['action'] ?? 'add_charge')));

        if ($action === 'record_payment') {
            $billId = (int) ($payload['bill_id'] ?? 0);
            $amount = (float) ($payload['amount'] ?? 0);
            $payMethod = (string) ($payload['payment_method'] ?? 'card');
            $billModel->recordPayment($billId, $amount, $payMethod);

            $resId = isset($payload['reservation_id']) ? (int) $payload['reservation_id'] : null;
            $ref = isset($payload['booking_reference']) ? (string) $payload['booking_reference'] : null;
            folioJson(200, $billModel->getFolioInvoice($resId, $ref));
        }

        $resId = isset($payload['reservation_id']) ? (int) $payload['reservation_id'] : 0;
        if ($resId <= 0 && !empty($payload['booking_reference'])) {
            $invoice = $billModel->getFolioInvoice(null, (string) $payload['booking_reference']);
            $resId = (int) $invoice['reservation_id'];
        }
        if ($resId <= 0) {
            folioJson(400, ['error' => 'reservation_id or booking_reference is required.']);
        }

        $category = (string) ($payload['category'] ?? 'room_service');
        $description = (string) ($payload['description'] ?? '');
        $amount = (float) ($payload['amount'] ?? 0);
        $quantity = max(1, (int) ($payload['quantity'] ?? 1));

        $updated = $billModel->addCharge($resId, $category, $description, $amount, $quantity);
        folioJson(201, $updated);
    }

    if ($method === 'DELETE') {
        $chargeId = (int) ($payload['charge_id'] ?? $_GET['charge_id'] ?? 0);
        if ($chargeId <= 0) {
            folioJson(400, ['error' => 'charge_id is required.']);
        }
        $updated = $billModel->deleteCharge($chargeId);
        folioJson(200, $updated);
    }

    folioJson(405, ['error' => 'Method not allowed. Use GET, POST, or DELETE.']);
} catch (InvalidArgumentException $e) {
    folioJson(400, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    folioJson(500, ['error' => 'Folio error: ' . $e->getMessage()]);
}
