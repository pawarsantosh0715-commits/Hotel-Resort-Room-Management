<#
.SYNOPSIS
    Live API Verification Suite for Day 20 Production MySQL Deployment.
.DESCRIPTION
    Tests all reservation, room, reception, folio, housekeeping, and auth APIs
    against the live Apache + MySQL server, including atomic booking, 409 conflict
    protection, check-in/check-out lifecycle, folio billing, and cleanup.
#>
param(
    [string]$BaseUrl = "http://localhost:8080/Hotel-Resort-Room-Management/backend/public/api",
    [string]$MysqlBin = "C:\xampp\mysql\bin\mysql.exe",
    [string]$DbName = "hotel_resort_db"
)

$ErrorActionPreference = "Stop"
$passed = 0
$failed = 0

function Assert-Test {
    param(
        [string]$Name,
        [scriptblock]$Block
    )
    try {
        & $Block
        Write-Host "[PASS] $Name" -ForegroundColor Green
        $script:passed++
    } catch {
        Write-Host "[FAIL] $Name : $($_.Exception.Message)" -ForegroundColor Red
        $script:failed++
    }
}

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Endpoint,
        [object]$Body = $null
    )
    $uri = "$BaseUrl/$Endpoint"
    $params = @{
        Uri             = $uri
        Method          = $Method
        Headers         = @{ Accept = "application/json" }
        UseBasicParsing = $true
    }
    if ($null -ne $Body) {
        $params.ContentType = "application/json"
        $params.Body = ($Body | ConvertTo-Json -Depth 5)
    }
    $resp = Invoke-WebRequest @params
    return @{
        StatusCode = [int]$resp.StatusCode
        Data       = ($resp.Content | ConvertFrom-Json)
    }
}

# 1. GET rooms.php
Assert-Test "GET rooms.php returns 18 seeded rooms" {
    $r = Invoke-Api -Method "GET" -Endpoint "rooms.php"
    if ($r.StatusCode -ne 200 -or $r.Data.rooms.Count -lt 18) {
        throw "Expected 200 and >= 18 rooms, got $($r.StatusCode) / $($r.Data.rooms.Count)"
    }
}

# 2. GET rooms.php availability filter
Assert-Test "GET rooms.php?check_in=...&check_out=...&guests=2 filters available rooms" {
    $r = Invoke-Api -Method "GET" -Endpoint "rooms.php?check_in=2027-02-10&check_out=2027-02-12&guests=2"
    if ($r.StatusCode -ne 200 -or $r.Data.rooms.Count -lt 1) {
        throw "Expected available rooms, got $($r.Data.rooms.Count)"
    }
}

# 3. GET room-details.php
Assert-Test "GET room-details.php calculates tariff & availability" {
    $r = Invoke-Api -Method "GET" -Endpoint "room-details.php?room_id=1&check_in=2027-02-10&check_out=2027-02-12&guests=2&meal_plan=CP"
    if ($r.StatusCode -ne 200 -or -not $r.Data.tariff.selected_plan.total_amount) {
        throw "Missing tariff calculation"
    }
}

# 4. GET reservations.php
Assert-Test "GET reservations.php returns seeded reservations" {
    $r = Invoke-Api -Method "GET" -Endpoint "reservations.php"
    if ($r.StatusCode -ne 200 -or $r.Data.reservations.Count -lt 9) {
        throw "Expected >= 9 reservations, got $($r.Data.reservations.Count)"
    }
}

# 5. POST reservations.php (create atomic reservation)
$createdRef = $null
$createdResId = $null
$testEmail = "day20.verify@example.com"

Assert-Test "POST reservations.php creates atomic booking + room_bill" {
    $payload = @{
        guest_name       = "Day20 VerifyGuest"
        email            = $testEmail
        phone            = "+91-99999-00020"
        id_proof         = "VERIFY-20"
        room_number      = "401"
        check_in_date    = "2027-03-10"
        check_out_date   = "2027-03-12"
        num_guests       = 2
        meal_plan        = "MAP"
        special_requests = "Day 20 live API verification"
    }
    $r = Invoke-Api -Method "POST" -Endpoint "reservations.php" -Body $payload
    if ($r.StatusCode -ne 201 -or -not $r.Data.booking_reference) {
        throw "Expected 201 with booking_reference"
    }
    $script:createdRef = $r.Data.booking_reference
    $script:createdResId = $r.Data.reservation_id
}

# 6. GET reservations.php?booking_reference=...
Assert-Test "GET reservations.php?booking_reference=... fetches created booking" {
    $r = Invoke-Api -Method "GET" -Endpoint "reservations.php?booking_reference=$createdRef"
    if ($r.StatusCode -ne 200 -or $r.Data.reservation.booking_reference -ne $createdRef) {
        throw "Reservation lookup failed for $createdRef"
    }
}

# 7. POST reservations.php double-booking conflict (expect 409)
Assert-Test "POST reservations.php rejects overlapping dates with HTTP 409" {
    $payload = @{
        email          = $testEmail
        room_number    = "401"
        check_in_date  = "2027-03-11"
        check_out_date = "2027-03-13"
        num_guests     = 2
        meal_plan      = "EP"
    }
    $got409 = $false
    try {
        Invoke-Api -Method "POST" -Endpoint "reservations.php" -Body $payload | Out-Null
    } catch {
        $resp = $_.Exception.Response
        if ($resp -and [int]$resp.StatusCode -eq 409) {
            $got409 = $true
        } else {
            throw "Expected HTTP 409, got $($_.Exception.Message)"
        }
    }
    if (-not $got409) {
        throw "Overlapping booking was not rejected"
    }
}

# 8. GET reception.php
Assert-Test "GET reception.php returns live occupancy summary" {
    $r = Invoke-Api -Method "GET" -Endpoint "reception.php"
    if ($r.StatusCode -ne 200 -or $null -eq $r.Data.live_occupancy) {
        throw "Missing live_occupancy"
    }
}

# 9. POST reception.php check_in -> check_out -> mark_room_available
Assert-Test "POST reception.php executes check_in and check_out lifecycle" {
    $ci = Invoke-Api -Method "POST" -Endpoint "reception.php" -Body @{
        action            = "check_in"
        booking_reference = $createdRef
    }
    if ($ci.Data.status -ne "checked_in") { throw "Check-in failed" }

    $co = Invoke-Api -Method "POST" -Endpoint "reception.php" -Body @{
        action              = "check_out"
        booking_reference   = $createdRef
        mark_room_available = $true
    }
    if ($co.Data.status -ne "checked_out") { throw "Check-out failed" }
}

# 10. Folio API (GET + POST add_charge + POST record_payment)
Assert-Test "GET/POST folio.php retrieves invoice, adds charge, and records payment" {
    $f1 = Invoke-Api -Method "GET" -Endpoint "folio.php?booking_reference=$createdRef"
    if ($f1.StatusCode -ne 200 -or -not $f1.Data.bill_id) { throw "Folio lookup failed" }

    $f2 = Invoke-Api -Method "POST" -Endpoint "folio.php" -Body @{
        action            = "add_charge"
        booking_reference = $createdRef
        category          = "spa"
        description       = "Day 20 Verification Spa"
        amount            = 1500
        quantity          = 1
    }
    if ($f2.StatusCode -ne 201) { throw "Failed to add folio charge" }

    $billId = $f2.Data.bill_id
    $f3 = Invoke-Api -Method "POST" -Endpoint "folio.php" -Body @{
        action            = "record_payment"
        bill_id           = $billId
        booking_reference = $createdRef
        amount            = 1000
        payment_method    = "card"
    }
    if ($f3.StatusCode -ne 200 -or [double]$f3.Data.gst_invoice.paid_amount -lt 1000) {
        throw "Payment recording failed"
    }
}

# 11. GET housekeeping.php
Assert-Test "GET housekeeping.php returns room status breakdown" {
    $r = Invoke-Api -Method "GET" -Endpoint "housekeeping.php"
    if ($r.StatusCode -ne 200 -or $null -eq $r.Data.summary) {
        throw "Housekeeping API failed"
    }
}

# 12. GET auth.php (verifies MySQL users table)
Assert-Test "GET auth.php returns seeded admin user from MySQL" {
    $r = Invoke-Api -Method "GET" -Endpoint "auth.php"
    if ($r.StatusCode -ne 200 -or $r.Data.users.Count -lt 1) {
        throw "Auth API users check failed"
    }
}

# Cleanup verification test records from MySQL
if ($createdResId) {
    & $MysqlBin -u root $DbName -e "DELETE FROM reservations WHERE id = $createdResId; DELETE FROM guests WHERE email = '$testEmail';"
    Write-Host "Cleaned up verification reservation ($createdRef) and test guest." -ForegroundColor DarkGray
}

Write-Host ""
Write-Host "Verification Summary: $passed passed, $failed failed."
if ($failed -gt 0) {
    exit 1
}
