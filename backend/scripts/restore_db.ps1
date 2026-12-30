<#
.SYNOPSIS
    Restore a MySQL backup dump into hotel_resort_db.
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [string]$MysqlBinDir = "C:\xampp\mysql\bin",
    [string]$DatabaseName = "hotel_resort_db",
    [string]$User = "root",
    [string]$HostName = "127.0.0.1",
    [string]$Port = "3306"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
    throw "Backup file not found: $BackupFile"
}

$mysql = Join-Path $MysqlBinDir "mysql.exe"
if (-not (Test-Path $mysql)) {
    throw "mysql.exe not found at $mysql"
}

Write-Host "Restoring $BackupFile into $DatabaseName..."
Get-Content $BackupFile -Raw | & $mysql --host=$HostName --port=$Port --user=$User $DatabaseName
if ($LASTEXITCODE -ne 0) {
    throw "Restore failed with exit code $LASTEXITCODE"
}

Write-Host "Restore completed. Verifying table counts:"
& $mysql --host=$HostName --port=$Port --user=$User $DatabaseName -e "SELECT 'room_types' AS tbl, COUNT(*) AS cnt FROM room_types UNION ALL SELECT 'rooms', COUNT(*) FROM rooms UNION ALL SELECT 'guests', COUNT(*) FROM guests UNION ALL SELECT 'reservations', COUNT(*) FROM reservations UNION ALL SELECT 'room_bills', COUNT(*) FROM room_bills;"

