<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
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

function authJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    exit;
}

function ensureUsersTable(PDO $db): void
{
    $driver = (string) $db->getAttribute(PDO::ATTR_DRIVER_NAME);
    if ($driver === 'mysql') {
        $db->exec(<<<SQL
            CREATE TABLE IF NOT EXISTS users (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(120) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                phone VARCHAR(30) NOT NULL DEFAULT '',
                password_hash VARCHAR(255) NOT NULL,
                role ENUM('guest', 'admin') NOT NULL DEFAULT 'guest',
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_users_email (email)
            ) ENGINE=InnoDB;
        SQL);
    } else {
        $db->exec(<<<SQL
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(120) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                phone VARCHAR(30) DEFAULT '',
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL DEFAULT 'guest'
                    CHECK (role IN ('guest', 'admin')),
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        SQL);
    }

    $count = (int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($count === 0) {
        $stmt = $db->prepare(
            'INSERT INTO users (name, email, phone, password_hash, role) VALUES (:name, :email, :phone, :hash, :role)'
        );
        $stmt->execute([
            ':name' => 'Resort Admin',
            ':email' => 'admin@aureliagrand.com',
            ':phone' => '+91 261 555 0199',
            ':hash' => password_hash('admin123', PASSWORD_DEFAULT),
            ':role' => 'admin',
        ]);
    }
}

try {
    $db = Database::getConnection();
    ensureUsersTable($db);

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'GET') {
        $users = $db->query('SELECT id, name, email, phone, role, created_at FROM users ORDER BY id DESC')->fetchAll();
        authJson(200, ['users' => $users]);
    }

    if ($method !== 'POST') {
        authJson(405, ['error' => 'Method not allowed. Use GET or POST.']);
    }

    $raw = file_get_contents('php://input');
    $payload = $_POST;
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            authJson(400, ['error' => 'Invalid JSON request body.']);
        }
        $payload = $decoded;
    }

    $action = strtolower(trim((string) ($payload['action'] ?? 'login')));
    $username = strtolower(trim((string) ($payload['username'] ?? '')));
    $email = strtolower(trim((string) ($payload['email'] ?? '')));
    $password = (string) ($payload['password'] ?? '');
    $role = in_array(($payload['role'] ?? 'guest'), ['guest', 'admin'], true) ? (string) $payload['role'] : 'guest';

    // Allow logging in with the short "admin" username in Admin Portal.
    if ($action === 'login' && $role === 'admin' && ($email === 'admin' || $username === 'admin')) {
        $email = 'admin@aureliagrand.com';
    }

    if ($email === '' || strlen($email) > 150 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        authJson(400, ['error' => 'Please enter a valid email address (max 150 characters).']);
    }

    if ($action === 'register') {
        $name = trim((string) ($payload['name'] ?? ''));
        $phone = trim((string) ($payload['phone'] ?? ''));
        $phoneDigits = preg_replace('/\D+/', '', $phone) ?? '';

        if (strlen($name) < 3 || strlen($name) > 60 || !preg_match('/^[A-Za-z][A-Za-z\s.\'-]{2,59}$/', $name)) {
            authJson(400, ['error' => 'Full name must be 3–60 characters and contain only letters.']);
        }
        if (strlen($phoneDigits) < 10 || strlen($phoneDigits) > 13 || str_starts_with($phoneDigits, '0')) {
            authJson(400, ['error' => 'Please enter a valid 10-digit phone number (cannot start with 0).']);
        }
        if (strlen($password) < 6 || strlen($password) > 64) {
            authJson(400, ['error' => 'Password must be between 6 and 64 characters long.']);
        }
        if (!preg_match('/^(?=.*[A-Za-z])(?=.*\d).{6,64}$/', $password)) {
            authJson(400, ['error' => 'Password must include at least 1 letter and 1 number.']);
        }

        $check = $db->prepare('SELECT id FROM users WHERE email = :email');
        $check->execute([':email' => $email]);
        if ($check->fetchColumn()) {
            authJson(409, ['error' => 'An account with this email already exists.']);
        }

        $stmt = $db->prepare(
            'INSERT INTO users (name, email, phone, password_hash, role) VALUES (:name, :email, :phone, :hash, :role)'
        );
        $stmt->execute([
            ':name' => $name,
            ':email' => $email,
            ':phone' => $phone,
            ':hash' => password_hash($password, PASSWORD_DEFAULT),
            ':role' => $role,
        ]);

        $userId = (int) $db->lastInsertId();
        authJson(201, [
            'user' => [
                'id' => $userId,
                'name' => $name,
                'email' => $email,
                'phone' => $phone,
                'role' => $role,
            ],
        ]);
    }

    if ($action === 'login') {
        if ($password === '') {
            authJson(400, ['error' => 'Password is required.']);
        }

        $stmt = $db->prepare('SELECT id, name, email, phone, password_hash, role FROM users WHERE email = :email');
        $stmt->execute([':email' => $email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string) $user['password_hash'])) {
            authJson(401, ['error' => 'Invalid email or password.']);
        }

        authJson(200, [
            'user' => [
                'id' => (int) $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'phone' => $user['phone'],
                'role' => $user['role'],
            ],
        ]);
    }

    authJson(400, ['error' => 'Invalid action. Use login or register.']);
} catch (Throwable $e) {
    authJson(500, ['error' => 'Authentication error: ' . $e->getMessage()]);
}
