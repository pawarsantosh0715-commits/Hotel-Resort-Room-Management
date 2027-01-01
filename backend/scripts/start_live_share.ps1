<#
.SYNOPSIS
    Generates the exact Live Share URL for other PCs on your Wi-Fi/LAN
    and checks XAMPP Apache / MySQL + Firewall status.
#>

$ErrorActionPreference = "SilentlyContinue"

Write-Host "`n=== Aurelia Grand - Multi-PC Live Share Check ===" -ForegroundColor Cyan

# 1. Detect XAMPP Apache port (8080 or 80)
$apachePort = $null
foreach ($port in @(8080, 80)) {
    $conn = Get-NetTCPConnection -State Listen -LocalPort $port | Select-Object -First 1
    if ($conn) {
        $apachePort = $port
        break
    }
}

$mysqlRunning = [bool](Get-NetTCPConnection -State Listen -LocalPort 3306 | Select-Object -First 1)

if (-not $apachePort) {
    Write-Host "[!] XAMPP Apache is NOT running on port 8080 or 80. Start Apache in XAMPP Control Panel first." -ForegroundColor Red
    exit 1
}

Write-Host "[OK] Apache running on port $apachePort" -ForegroundColor Green
if ($mysqlRunning) {
    Write-Host "[OK] MySQL running on port 3306" -ForegroundColor Green
} else {
    Write-Host "[!] MySQL is NOT running on port 3306. Start MySQL in XAMPP Control Panel!" -ForegroundColor Red
}

# 2. Get LAN IPv4 address
$ips = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.InterfaceAlias -notlike "*Loopback*" -and $_.IPAddress -notlike "169.254.*" } |
    Select-Object -ExpandProperty IPAddress

$portSuffix = if ($apachePort -eq 80) { "" } else { ":$apachePort" }

Write-Host "`n--- Doosre PC par yeh link open karein (Same Wi-Fi / LAN) ---" -ForegroundColor Yellow
foreach ($ip in $ips) {
    Write-Host "  http://${ip}${portSuffix}/Hotel-Resort-Room-Management/build/" -ForegroundColor White
}

Write-Host "`n--- Agar doosre PC par open na ho to (Admin PowerShell me run karein) ---" -ForegroundColor Cyan
Write-Host "  netsh advfirewall firewall add rule name=`"XAMPP Apache $apachePort`" dir=in action=allow protocol=TCP localport=$apachePort"

Write-Host "`n--- Alag Internet / City se live dekhne ke liye ---" -ForegroundColor Cyan
Write-Host "  cloudflared tunnel --url http://localhost:$apachePort"
Write-Host "  (Isse ek public HTTPS link milega jo kisi bhi PC par bina kisi setup ke chalega)`n"
