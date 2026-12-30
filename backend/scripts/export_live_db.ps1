<#
.SYNOPSIS
    Exports the current live MySQL database (hotel_resort_db) into backend/database/hotel_resort_db_live.sql
    so that committing and pushing syncs the latest database to other PCs on git pull.
#>
param(
    [string]$MysqlBinDir = "C:\xampp\mysql\bin",
    [string]$DatabaseName = "hotel_resort_db",
    [string]$HostName = "127.0.0.1",
    [string]$Port = "3306",
    [string]$User = "root",
    [string]$Password = ""
)

$ErrorActionPreference = "Stop"

$backendDir = Split-Path -Parent $PSScriptRoot
$outFile = Join-Path $backendDir "database\hotel_resort_db_live.sql"
$hashFile = Join-Path $backendDir "storage\.mysql_sync_hash"
$mysqldump = Join-Path $MysqlBinDir "mysqldump.exe"

if (-not (Test-Path $mysqldump)) {
    throw "mysqldump.exe not found at $mysqldump"
}

$args = @(
    "--host=$HostName",
    "--port=$Port",
    "--user=$User",
    "--databases", $DatabaseName,
    "--single-transaction",
    "--routines",
    "--triggers",
    "--events",
    "--add-drop-table"
)

if ($Password -ne "") {
    $args = @("--password=$Password") + $args
}

& $mysqldump @args | Out-File -FilePath $outFile -Encoding utf8
if ($LASTEXITCODE -ne 0) {
    throw "mysqldump failed with exit code $LASTEXITCODE"
}

$sha1 = (Get-FileHash -Path $outFile -Algorithm SHA1).Hash.ToLowerInvariant()
$storageDir = Split-Path -Parent $hashFile
if (-not (Test-Path $storageDir)) {
    New-Item -ItemType Directory -Path $storageDir -Force | Out-Null
}
Set-Content -Path $hashFile -Value $sha1 -NoNewline

Write-Host "Exported live DB to $outFile (SHA1: $sha1)"
Write-Host "Now run: git add backend/database/hotel_resort_db_live.sql && git commit -m 'Sync live database' && git push"
