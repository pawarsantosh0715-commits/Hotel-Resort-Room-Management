<?php

declare(strict_types=1);

namespace App;

use PDO;
use PDOException;
use RuntimeException;

/**
 * PDO database connection manager supporting SQLite (default) and MySQL.
 */
final class Database
{
    private static ?PDO $instance = null;

    public static function getConnection(): PDO
    {
        if (self::$instance !== null) {
            return self::$instance;
        }

        self::loadEnv();
        $driver = getenv('DB_DRIVER');

        if ($driver === false || $driver === '') {
            // Auto-detect XAMPP MySQL (hotel_resort_db) when .env is absent; fall back to SQLite.
            try {
                $pdo = self::connectMysql();
                self::$instance = $pdo;
                return $pdo;
            } catch (PDOException) {
                $driver = 'sqlite';
            }
        }

        try {
            if ($driver === 'mysql') {
                $pdo = self::connectMysql();
            } else {
                $storageDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage';
                if (!is_dir($storageDir)) {
                    mkdir($storageDir, 0775, true);
                }

                $dbPath = getenv('DB_SQLITE_PATH') ?: ($storageDir . DIRECTORY_SEPARATOR . 'hotel.sqlite');
                $isNewDb = !file_exists($dbPath);

                $pdo = new PDO('sqlite:' . $dbPath, null, null, [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                ]);
                $pdo->exec('PRAGMA foreign_keys = ON;');

                if ($isNewDb) {
                    self::initializeSqlite($pdo);
                } else {
                    self::ensureSqliteIndexes($pdo);
                }
            }

            self::$instance = $pdo;
            return $pdo;
        } catch (PDOException $e) {
            throw new RuntimeException('Database connection failed: ' . $e->getMessage(), 0, $e);
        }
    }

    private static function connectMysql(): PDO
    {
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $port = getenv('DB_PORT') ?: '3306';
        $dbName = getenv('DB_NAME') ?: 'hotel_resort_db';
        $user = getenv('DB_USER') ?: 'root';
        $pass = getenv('DB_PASS') ?: '';

        self::syncLiveDumpIfUpdated($host, $port, $dbName, $user, $pass);

        $dsn = "mysql:host={$host};port={$port};dbname={$dbName};charset=utf8mb4";
        return new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }

    /**
     * Automatically imports backend/database/hotel_resort_db_live.sql into MySQL
     * whenever the SQL dump changes (e.g. after git pull on another PC).
     */
    private static function syncLiveDumpIfUpdated(
        string $host,
        string $port,
        string $dbName,
        string $user,
        string $pass
    ): void {
        $baseDir = dirname(__DIR__);
        $dumpPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'hotel_resort_db_live.sql';
        if (!is_file($dumpPath)) {
            return;
        }

        $currentHash = sha1_file($dumpPath);
        if ($currentHash === false) {
            return;
        }

        $storageDir = $baseDir . DIRECTORY_SEPARATOR . 'storage';
        if (!is_dir($storageDir)) {
            mkdir($storageDir, 0775, true);
        }
        $hashPath = $storageDir . DIRECTORY_SEPARATOR . '.mysql_sync_hash';
        $savedHash = is_file($hashPath) ? trim((string) file_get_contents($hashPath)) : '';

        if ($savedHash === $currentHash) {
            return;
        }

        $sql = file_get_contents($dumpPath);
        if ($sql === false || trim($sql) === '') {
            return;
        }
        // Strip UTF-8 BOM if present (e.g. from PowerShell Out-File).
        $sql = preg_replace('/^\xEF\xBB\xBF/', '', $sql) ?? $sql;
        // Ensure dump imports into the configured DB_NAME (e.g. Railway 'railway') rather than a hardcoded local DB name.
        $sql = preg_replace('/^\s*CREATE\s+DATABASE\b[^;]*;/im', '', $sql) ?? $sql;
        $sql = preg_replace('/^\s*USE\s+`?[^`;]+`?\s*;/im', '', $sql) ?? $sql;

        $bootstrapPdo = new PDO("mysql:host={$host};port={$port};charset=utf8mb4", $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES => true,
        ]);
        $bootstrapPdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");
        $bootstrapPdo->exec("USE `{$dbName}`;");

        // Never overwrite an already-initialized live database (e.g. when a 2nd PC connects to Railway).
        $hasRoomsTable = (bool) $bootstrapPdo->query("SHOW TABLES LIKE 'rooms'")->fetchColumn();
        if ($hasRoomsTable) {
            file_put_contents($hashPath, $currentHash);
            return;
        }

        $bootstrapPdo->exec($sql);

        file_put_contents($hashPath, $currentHash);
    }

    /**
     * Auto-creates tables and seeds initial data on first SQLite run.
     */
    private static function initializeSqlite(PDO $pdo): void
    {
        $baseDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'database';
        $schemaSql = file_get_contents($baseDir . DIRECTORY_SEPARATOR . 'schema_sqlite.sql');
        if ($schemaSql === false) {
            throw new RuntimeException('Unable to read database/schema_sqlite.sql');
        }
        $pdo->exec($schemaSql);

        $seedSql = file_get_contents($baseDir . DIRECTORY_SEPARATOR . 'seed.sql');
        if ($seedSql !== false) {
            $pdo->exec($seedSql);
        }
    }

    /**
     * Loads key=value pairs from backend/.env if not already set in the process environment.
     */
    private static function loadEnv(): void
    {
        $envPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
        if (!is_file($envPath)) {
            return;
        }

        $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }

        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
                continue;
            }
            [$key, $value] = explode('=', $trimmed, 2);
            $key = trim($key);
            $value = trim($value, " \t\n\r\0\x0B\"'");
            if ($key !== '' && getenv($key) === false) {
                putenv("{$key}={$value}");
                $_ENV[$key] = $value;
            }
        }
    }

    /**
     * Ensures schema columns and Day 19 reservation date-range indexes exist on pre-initialized SQLite databases.
     */
    private static function ensureSqliteIndexes(PDO $pdo): void
    {
        $cols = $pdo->query("PRAGMA table_info('rooms')")->fetchAll();
        $colNames = array_column($cols, 'name');
        if (!in_array('custom_rate', $colNames, true)) {
            $pdo->exec('ALTER TABLE rooms ADD COLUMN custom_rate DECIMAL(10, 2);');
        }
        if (!in_array('custom_amenities', $colNames, true)) {
            $pdo->exec('ALTER TABLE rooms ADD COLUMN custom_amenities TEXT;');
        }

        $pdo->exec(<<<SQL
            CREATE INDEX IF NOT EXISTS idx_reservations_dates ON reservations(check_in_date, check_out_date);
            CREATE INDEX IF NOT EXISTS idx_reservations_check_out ON reservations(check_out_date);
            CREATE INDEX IF NOT EXISTS idx_reservations_status_dates ON reservations(status, check_in_date, check_out_date);
        SQL);
    }
}
