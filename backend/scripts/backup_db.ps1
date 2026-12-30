<#
.SYNOPSIS
    Automated Day 20 Database Backup Script for Hotel & Resort Room Management.
.DESCRIPTION
    Creates a timestamped MySQL dump using mysqldump (with --single-transaction),
    backs up SQLite fallback storage if present, verifies the dump integrity,
    and prunes backups older than the retention count (default: 14).
#>
param(
    [int]$RetentionCount = 14,
    [string]$MysqlBinDir = "C:\xampp\mysql\bin"
)

$ErrorActionPreference = "Stop"

$backendDir = Split-Path -Parent $PSScriptRoot
$backupDir = Join-Path $backendDir "backups"
$envFile = Join-Path $backendDir ".env"

if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}

# Load backend/.env defaults
$config = @{
    DB_DRIVER = "mysql"
    DB_HOST   = "127.0.0.1"
    DB_PORT   = "3306"
    DB_NAME   = "hotel_resort_db"
    DB_USER   = "root"
    DB_PASS   = ""
}

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $k = $parts[0].Trim()
            $v = $parts[1].Trim().Trim('"').Trim("'")
            if ($config.ContainsKey($k)) {
                $config[$k] = $v
            }
        }
    }
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$mysqldump = Join-Path $MysqlBinDir "mysqldump.exe"

if (-not (Test-Path $mysqldump)) {
    throw "mysqldump.exe not found at $mysqldump"
}

$dumpFile = Join-Path $backupDir "$($config['DB_NAME'])_$timestamp.sql"

$dumpArgs = @(
    "--host=$($config['DB_HOST'])",
    "--port=$($config['DB_PORT'])",
    "--user=$($config['DB_USER'])",
    "--single-transaction",
    "--routines",
    "--triggers",
    "--events",
    "--add-drop-table",
    $config['DB_NAME']
)

if ($config['DB_PASS'] -ne "") {
    $dumpArgs = @("--password=$($config['DB_PASS'])") + $dumpArgs
}

Write-Host "Creating MySQL backup: $dumpFile"
& $mysqldump @dumpArgs | Out-File -FilePath $dumpFile -Encoding utf8
if ($LASTEXITCODE -ne 0) {
    throw "mysqldump failed with exit code $LASTEXITCODE"
}

$fileInfo = Get-Item $dumpFile
if ($fileInfo.Length -lt 1024) {
    throw "Backup file looks unexpectedly small ($($fileInfo.Length) bytes)."
}

# Verify core tables are present in the dump
$dumpContent = Get-Content $dumpFile -Raw
foreach ($table in @("room_types", "rooms", "guests", "reservations", "room_bills")) {
    if ($dumpContent -notmatch "CREATE TABLE ``$table``") {
        throw "Backup verification failed: missing table '$table' in dump."
    }
}

Write-Host "Verified MySQL backup ($($fileInfo.Length) bytes): $dumpFile"

# Also snapshot SQLite fallback file if present
$sqlitePath = Join-Path $backendDir "storage\hotel.sqlite"
if (Test-Path $sqlitePath) {
    $sqliteBackup = Join-Path $backupDir "hotel_sqlite_$timestamp.sqlite"
    Copy-Item -Path $sqlitePath -Destination $sqliteBackup -Force
    Write-Host "Backed up SQLite storage: $sqliteBackup"
}

# Retention pruning for .sql backups
$oldSqlBackups = Get-ChildItem -Path $backupDir -Filter "$($config['DB_NAME'])_*.sql" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -Skip $RetentionCount

foreach ($old in $oldSqlBackups) {
    Remove-Item $old.FullName -Force
    Write-Host "Pruned old backup: $($old.Name)"
}

Write-Host "Backup completed successfully."

