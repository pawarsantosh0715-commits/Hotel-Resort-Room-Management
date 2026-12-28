<?php

declare(strict_types=1);

session_start();

spl_autoload_register(function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $file = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR
        . str_replace('\\', DIRECTORY_SEPARATOR, $relative) . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use App\Database;
use App\Models\Guest;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomBill;
use App\Models\RoomType;

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function redirectTab(string $tab): never
{
    header('Location: ?tab=' . urlencode($tab));
    exit;
}

$db = Database::getConnection();
$roomTypeModel = new RoomType($db);
$roomModel = new Room($db);
$guestModel = new Guest($db);
$reservationModel = new Reservation($db);
$billModel = new RoomBill($db);

$allowedTabs = ['schema', 'availability', 'rooms', 'guests', 'reservations', 'bills'];
$tab = in_array($_GET['tab'] ?? 'schema', $allowedTabs, true) ? (string) $_GET['tab'] : 'schema';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    $returnTab = in_array($_POST['return_tab'] ?? '', $allowedTabs, true) ? (string) $_POST['return_tab'] : $tab;

    try {
        switch ($action) {
            case 'create_room_type':
                $roomTypeModel->create($_POST);
                $_SESSION['flash_success'] = 'Room type created.';
                break;
            case 'create_room':
                $roomModel->create($_POST);
                $_SESSION['flash_success'] = 'Room added.';
                break;
            case 'update_room_status':
                $roomModel->updateStatus((int) $_POST['room_id'], (string) $_POST['status']);
                $_SESSION['flash_success'] = 'Room status updated.';
                break;
            case 'create_guest':
                $guestModel->create($_POST);
                $_SESSION['flash_success'] = 'Guest registered.';
                break;
            case 'create_reservation':
                $reservationModel->create($_POST);
                $_SESSION['flash_success'] = 'Reservation created and room bill generated.';
                break;
            case 'update_reservation_status':
                $reservationModel->updateStatus((int) $_POST['reservation_id'], (string) $_POST['status']);
                $_SESSION['flash_success'] = 'Reservation status updated.';
                break;
            case 'reception_transition':
                $res = $reservationModel->transitionStatus(
                    (int) $_POST['reservation_id'],
                    null,
                    (string) $_POST['target_status']
                );
                $_SESSION['flash_success'] = "{$res['booking_reference']} transitioned to {$res['status']} (Room {$res['room']['room_number']} is now {$res['room']['status']}).";
                break;
            case 'record_payment':
                $billModel->recordPayment((int) $_POST['bill_id'], (float) $_POST['amount'], (string) $_POST['payment_method']);
                $_SESSION['flash_success'] = 'Payment recorded.';
                break;
            default:
                $_SESSION['flash_error'] = 'Unknown action.';
        }
    } catch (Throwable $ex) {
        $_SESSION['flash_error'] = $ex->getMessage();
    }

    redirectTab($returnTab);
}

$flashSuccess = $_SESSION['flash_success'] ?? null;
$flashError = $_SESSION['flash_error'] ?? null;
unset($_SESSION['flash_success'], $_SESSION['flash_error']);

$roomTypes = $roomTypeModel->all();
$rooms = $roomModel->all();
$guests = $guestModel->all();
$reservations = $reservationModel->all();
$bills = $billModel->all();

$availCheckIn = (string) ($_GET['check_in'] ?? date('Y-m-d'));
$availCheckOut = (string) ($_GET['check_out'] ?? date('Y-m-d', strtotime('+2 days')));
$availRoomTypeId = isset($_GET['room_type_id']) && $_GET['room_type_id'] !== '' ? (int) $_GET['room_type_id'] : null;
$availGuests = max(1, (int) ($_GET['num_guests'] ?? 1));
$availableRooms = [];
$availError = null;
if ($tab === 'availability') {
    try {
        $availableRooms = $roomModel->findAvailable($availCheckIn, $availCheckOut, $availRoomTypeId, $availGuests);
    } catch (Throwable $ex) {
        $availError = $ex->getMessage();
    }
}

$availableRoomsCount = count(array_filter($rooms, static fn(array $r): bool => $r['status'] === 'available'));
$activeReservationsCount = count(array_filter($reservations, static fn(array $r): bool => in_array($r['status'], ['confirmed', 'checked_in'], true)));
$outstandingBalance = array_reduce(
    $bills,
    static fn(float $carry, array $b): float => $carry + max(0.0, (float) $b['total_amount'] - (float) $b['paid_amount']),
    0.0
);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hotel &amp; Resort Room Management (PHP)</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
<header class="topbar">
    <div>
        <h1>Hotel &amp; Resort Room Management</h1>
        <div class="subtitle">Project 2 · Day 11 Relational DB Schema &amp; PHP/PDO Application</div>
    </div>
    <div class="subtitle">Tables: <span class="mono">room_types, rooms, guests, reservations, room_bills</span></div>
</header>

<nav class="nav">
    <a href="?tab=schema" class="<?= $tab === 'schema' ? 'active' : '' ?>">DB Schema &amp; Overview</a>
    <a href="?tab=availability" class="<?= $tab === 'availability' ? 'active' : '' ?>">Availability Search</a>
    <a href="?tab=rooms" class="<?= $tab === 'rooms' ? 'active' : '' ?>">Room Types &amp; Rooms (<?= count($rooms) ?>)</a>
    <a href="?tab=guests" class="<?= $tab === 'guests' ? 'active' : '' ?>">Guests (<?= count($guests) ?>)</a>
    <a href="?tab=reservations" class="<?= $tab === 'reservations' ? 'active' : '' ?>">Reservations (<?= count($reservations) ?>)</a>
    <a href="?tab=bills" class="<?= $tab === 'bills' ? 'active' : '' ?>">Room Bills (<?= count($bills) ?>)</a>
</nav>

<main class="container">
    <?php if ($flashSuccess): ?>
        <div class="alert alert-success"><?= e($flashSuccess) ?></div>
    <?php endif; ?>
    <?php if ($flashError): ?>
        <div class="alert alert-error"><?= e($flashError) ?></div>
    <?php endif; ?>

    <section class="stats-grid">
        <div class="stat-card">
            <div class="label">Room Types</div>
            <div class="value"><?= count($roomTypes) ?></div>
        </div>
        <div class="stat-card">
            <div class="label">Available Rooms</div>
            <div class="value"><?= $availableRoomsCount ?> / <?= count($rooms) ?></div>
        </div>
        <div class="stat-card">
            <div class="label">Registered Guests</div>
            <div class="value"><?= count($guests) ?></div>
        </div>
        <div class="stat-card">
            <div class="label">Active Reservations</div>
            <div class="value"><?= $activeReservationsCount ?></div>
        </div>
        <div class="stat-card">
            <div class="label">Outstanding Bills</div>
            <div class="value">$<?= number_format($outstandingBalance, 2) ?></div>
        </div>
    </section>

    <?php if ($tab === 'schema'): ?>
        <section class="card">
            <h2>Relational Database Schema (5 Core Tables)</h2>
            <div class="grid-2">
                <div class="schema-box">
                    <h3>room_types</h3>
                    <ul>
                        <li><strong>PK:</strong> <span class="mono">id</span></li>
                        <li><strong>Unique:</strong> <span class="mono">code</span></li>
                        <li><strong>Columns:</strong> <span class="mono">name, description, base_rate, max_occupancy, amenities</span></li>
                        <li><strong>Relation:</strong> 1:N with <span class="mono">rooms</span></li>
                    </ul>
                </div>
                <div class="schema-box">
                    <h3>rooms</h3>
                    <ul>
                        <li><strong>PK:</strong> <span class="mono">id</span></li>
                        <li><strong>Unique:</strong> <span class="mono">room_number</span></li>
                        <li><strong>FK:</strong> <span class="mono">room_type_id &rarr; room_types(id)</span></li>
                        <li><strong>Columns:</strong> <span class="mono">floor, status (available|occupied|cleaning|maintenance), notes</span></li>
                    </ul>
                </div>
                <div class="schema-box">
                    <h3>guests</h3>
                    <ul>
                        <li><strong>PK:</strong> <span class="mono">id</span></li>
                        <li><strong>Unique:</strong> <span class="mono">email</span></li>
                        <li><strong>Columns:</strong> <span class="mono">first_name, last_name, phone, id_type, id_number, address, vip_status</span></li>
                        <li><strong>Relation:</strong> 1:N with <span class="mono">reservations</span></li>
                    </ul>
                </div>
                <div class="schema-box">
                    <h3>reservations</h3>
                    <ul>
                        <li><strong>PK:</strong> <span class="mono">id</span></li>
                        <li><strong>Unique:</strong> <span class="mono">booking_reference</span></li>
                        <li><strong>FKs:</strong> <span class="mono">guest_id &rarr; guests(id)</span>, <span class="mono">room_id &rarr; rooms(id)</span></li>
                        <li><strong>Columns:</strong> <span class="mono">check_in_date, check_out_date, num_guests, status, special_requests</span></li>
                    </ul>
                </div>
                <div class="schema-box">
                    <h3>room_bills</h3>
                    <ul>
                        <li><strong>PK:</strong> <span class="mono">id</span></li>
                        <li><strong>Unique:</strong> <span class="mono">bill_number</span>, <span class="mono">reservation_id</span></li>
                        <li><strong>FK:</strong> <span class="mono">reservation_id &rarr; reservations(id)</span> (1:1)</li>
                        <li><strong>Columns:</strong> <span class="mono">room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method</span></li>
                    </ul>
                </div>
            </div>
        </section>
    <?php elseif ($tab === 'availability'): ?>
        <section class="card">
            <h2>Date-Overlap Room Availability Search</h2>
            <p class="subtitle" style="margin-top:0;color:var(--slate-500);">
                Uses half-open interval logic <span class="mono">[check_in_date, check_out_date)</span> so same-day check-out/check-in turnover is allowed while overlapping active bookings are blocked.
            </p>
            <form method="get" class="form-grid">
                <input type="hidden" name="tab" value="availability">
                <div><label>Check-in Date</label><input type="date" name="check_in" value="<?= e($availCheckIn) ?>" required></div>
                <div><label>Check-out Date</label><input type="date" name="check_out" value="<?= e($availCheckOut) ?>" required></div>
                <div>
                    <label>Room Type</label>
                    <select name="room_type_id">
                        <option value="">All Types</option>
                        <?php foreach ($roomTypes as $rt): ?>
                            <option value="<?= (int) $rt['id'] ?>" <?= $availRoomTypeId === (int) $rt['id'] ? 'selected' : '' ?>>
                                <?= e($rt['name']) ?> ($<?= number_format((float) $rt['base_rate'], 2) ?>)
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div><label>Guests</label><input type="number" min="1" name="num_guests" value="<?= (int) $availGuests ?>" required></div>
                <div><button type="submit">Check Availability</button></div>
            </form>
        </section>

        <?php if ($availError): ?>
            <div class="alert alert-error"><?= e($availError) ?></div>
        <?php else: ?>
            <section class="card">
                <h2>Available Rooms (<?= count($availableRooms) ?>) for <span class="mono"><?= e($availCheckIn) ?> &rarr; <?= e($availCheckOut) ?></span></h2>
                <?php if ($availableRooms === []): ?>
                    <p>No rooms match your criteria for those dates.</p>
                <?php else: ?>
                    <table>
                        <thead>
                        <tr>
                            <th>Room #</th>
                            <th>Type</th>
                            <th>Floor</th>
                            <th>Max Occ.</th>
                            <th>Rate / Night</th>
                            <th>Quick Book</th>
                        </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($availableRooms as $ar): ?>
                            <tr>
                                <td class="mono"><strong><?= e($ar['room_number']) ?></strong></td>
                                <td><?= e($ar['room_type_name']) ?> <small class="mono">(<?= e($ar['room_type_code']) ?>)</small></td>
                                <td><?= (int) $ar['floor'] ?></td>
                                <td><?= (int) $ar['max_occupancy'] ?></td>
                                <td>$<?= number_format((float) $ar['base_rate'], 2) ?></td>
                                <td>
                                    <form method="post" class="inline-form">
                                        <input type="hidden" name="action" value="create_reservation">
                                        <input type="hidden" name="return_tab" value="reservations">
                                        <input type="hidden" name="room_id" value="<?= (int) $ar['id'] ?>">
                                        <input type="hidden" name="check_in_date" value="<?= e($availCheckIn) ?>">
                                        <input type="hidden" name="check_out_date" value="<?= e($availCheckOut) ?>">
                                        <input type="hidden" name="num_guests" value="<?= (int) $availGuests ?>">
                                        <select name="guest_id" required>
                                            <?php foreach ($guests as $g): ?>
                                                <option value="<?= (int) $g['id'] ?>"><?= e($g['first_name'] . ' ' . $g['last_name']) ?></option>
                                            <?php endforeach; ?>
                                        </select>
                                        <button type="submit" class="btn-sm">Book</button>
                                    </form>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                <?php endif; ?>
            </section>
        <?php endif; ?>
    <?php elseif ($tab === 'rooms'): ?>
        <section class="card">
            <h2>Room Types</h2>
            <table>
                <thead>
                <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Base Rate</th>
                    <th>Max Occ.</th>
                    <th>Rooms (Avail / Total)</th>
                    <th>Amenities</th>
                </tr>
                </thead>
                <tbody>
                <?php foreach ($roomTypes as $rt): ?>
                    <tr>
                        <td class="mono"><?= e($rt['code']) ?></td>
                        <td><strong><?= e($rt['name']) ?></strong><br><small><?= e($rt['description']) ?></small></td>
                        <td>$<?= number_format((float) $rt['base_rate'], 2) ?></td>
                        <td><?= (int) $rt['max_occupancy'] ?></td>
                        <td><?= (int) $rt['available_rooms'] ?> / <?= (int) $rt['total_rooms'] ?></td>
                        <td class="mono"><?= e($rt['amenities']) ?></td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </section>

        <section class="card">
            <h2>Add Room Type</h2>
            <form method="post" class="form-grid">
                <input type="hidden" name="action" value="create_room_type">
                <input type="hidden" name="return_tab" value="rooms">
                <div><label>Code</label><input name="code" placeholder="JSU-OCN" required></div>
                <div><label>Name</label><input name="name" placeholder="Junior Ocean Suite" required></div>
                <div><label>Base Rate ($)</label><input type="number" step="0.01" min="0" name="base_rate" required></div>
                <div><label>Max Occupancy</label><input type="number" min="1" name="max_occupancy" value="2" required></div>
                <div><label>Amenities (comma-sep)</label><input name="amenities" placeholder="Wi-Fi, Balcony, Bathtub"></div>
                <div><label>Description</label><input name="description" placeholder="Short description"></div>
                <div><button type="submit">Add Room Type</button></div>
            </form>
        </section>

        <section class="card">
            <h2>Rooms</h2>
            <table>
                <thead>
                <tr>
                    <th>Room #</th>
                    <th>Type</th>
                    <th>Floor</th>
                    <th>Rate</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th>Change Status</th>
                    <th>Details API</th>
                </tr>
                </thead>
                <tbody>
                <?php foreach ($rooms as $r): ?>
                    <tr>
                        <td class="mono"><strong><?= e($r['room_number']) ?></strong></td>
                        <td><?= e($r['room_type_name']) ?> <small class="mono">(<?= e($r['room_type_code']) ?>)</small></td>
                        <td><?= (int) $r['floor'] ?></td>
                        <td>$<?= number_format((float) $r['base_rate'], 2) ?></td>
                        <td><span class="badge badge-<?= e($r['status']) ?>"><?= e($r['status']) ?></span></td>
                        <td><?= e($r['notes']) ?></td>
                        <td>
                            <form method="post" class="inline-form">
                                <input type="hidden" name="action" value="update_room_status">
                                <input type="hidden" name="return_tab" value="rooms">
                                <input type="hidden" name="room_id" value="<?= (int) $r['id'] ?>">
                                <select name="status">
                                    <?php foreach (Room::VALID_STATUSES as $st): ?>
                                        <option value="<?= e($st) ?>" <?= $r['status'] === $st ? 'selected' : '' ?>><?= e($st) ?></option>
                                    <?php endforeach; ?>
                                </select>
                                <button type="submit" class="btn-sm">Save</button>
                            </form>
                        </td>
                        <td><a class="mono" href="api/room-details.php?room_id=<?= (int) $r['id'] ?>&amp;meal_plan=CP" target="_blank">JSON</a></td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </section>

        <section class="card">
            <h2>Add Room</h2>
            <form method="post" class="form-grid">
                <input type="hidden" name="action" value="create_room">
                <input type="hidden" name="return_tab" value="rooms">
                <div><label>Room Number</label><input name="room_number" placeholder="302" required></div>
                <div>
                    <label>Room Type</label>
                    <select name="room_type_id" required>
                        <?php foreach ($roomTypes as $rt): ?>
                            <option value="<?= (int) $rt['id'] ?>"><?= e($rt['name']) ?> ($<?= number_format((float) $rt['base_rate'], 2) ?>)</option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div><label>Floor</label><input type="number" name="floor" value="1" required></div>
                <div>
                    <label>Initial Status</label>
                    <select name="status">
                        <?php foreach (Room::VALID_STATUSES as $st): ?>
                            <option value="<?= e($st) ?>"><?= e($st) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div><label>Notes</label><input name="notes" placeholder="Optional notes"></div>
                <div><button type="submit">Add Room</button></div>
            </form>
        </section>
    <?php elseif ($tab === 'guests'): ?>
        <section class="card">
            <h2>Register Guest</h2>
            <form method="post" class="form-grid">
                <input type="hidden" name="action" value="create_guest">
                <input type="hidden" name="return_tab" value="guests">
                <div><label>First Name</label><input name="first_name" required></div>
                <div><label>Last Name</label><input name="last_name" required></div>
                <div><label>Email</label><input type="email" name="email" required></div>
                <div><label>Phone</label><input name="phone" required></div>
                <div>
                    <label>ID Type</label>
                    <select name="id_type">
                        <?php foreach (Guest::VALID_ID_TYPES as $it): ?>
                            <option value="<?= e($it) ?>"><?= e($it) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div><label>ID Number</label><input name="id_number" required></div>
                <div><label>Address</label><input name="address"></div>
                <div>
                    <label>VIP</label>
                    <select name="vip_status">
                        <option value="0">Standard</option>
                        <option value="1">VIP</option>
                    </select>
                </div>
                <div><button type="submit">Register Guest</button></div>
            </form>
        </section>

        <section class="card">
            <h2>Guests Directory</h2>
            <table>
                <thead>
                <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>ID</th>
                    <th>Address</th>
                    <th>Reservations</th>
                </tr>
                </thead>
                <tbody>
                <?php foreach ($guests as $g): ?>
                    <tr>
                        <td>
                            <strong><?= e($g['first_name'] . ' ' . $g['last_name']) ?></strong>
                            <?php if ((int) $g['vip_status'] === 1): ?>
                                <span class="badge badge-confirmed">VIP</span>
                            <?php endif; ?>
                        </td>
                        <td><?= e($g['email']) ?></td>
                        <td><?= e($g['phone']) ?></td>
                        <td class="mono"><?= e($g['id_type']) ?>: <?= e($g['id_number']) ?></td>
                        <td><?= e($g['address']) ?></td>
                        <td><?= (int) $g['reservation_count'] ?></td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </section>
    <?php elseif ($tab === 'reservations'): ?>
        <section class="card">
            <h2>New Reservation</h2>
            <form method="post" class="form-grid">
                <input type="hidden" name="action" value="create_reservation">
                <input type="hidden" name="return_tab" value="reservations">
                <div>
                    <label>Guest</label>
                    <select name="guest_id" required>
                        <?php foreach ($guests as $g): ?>
                            <option value="<?= (int) $g['id'] ?>"><?= e($g['first_name'] . ' ' . $g['last_name']) ?> (<?= e($g['email']) ?>)</option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div>
                    <label>Room</label>
                    <select name="room_id" required>
                        <?php foreach ($rooms as $r): ?>
                            <option value="<?= (int) $r['id'] ?>">Room <?= e($r['room_number']) ?> — <?= e($r['room_type_name']) ?> ($<?= number_format((float) $r['base_rate'], 2) ?>)</option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div><label>Check-in</label><input type="date" name="check_in_date" value="<?= date('Y-m-d') ?>" required></div>
                <div><label>Check-out</label><input type="date" name="check_out_date" value="<?= date('Y-m-d', strtotime('+2 days')) ?>" required></div>
                <div><label>Guests</label><input type="number" min="1" name="num_guests" value="2" required></div>
                <div><label>Special Requests</label><input name="special_requests" placeholder="Optional"></div>
                <div><button type="submit">Book Room</button></div>
            </form>
        </section>

        <section class="card">
            <h2>Reservations</h2>
            <table>
                <thead>
                <tr>
                    <th>Reference</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Bill</th>
                    <th>Update</th>
                </tr>
                </thead>
                <tbody>
                <?php foreach ($reservations as $res): ?>
                    <tr>
                        <td class="mono"><strong><?= e($res['booking_reference']) ?></strong></td>
                        <td><?= e($res['guest_first_name'] . ' ' . $res['guest_last_name']) ?></td>
                        <td>Room <?= e($res['room_number']) ?> <small>(<?= e($res['room_type_name']) ?>)</small></td>
                        <td class="mono"><?= e($res['check_in_date']) ?> &rarr; <?= e($res['check_out_date']) ?></td>
                        <td><span class="badge badge-<?= e($res['status']) ?>"><?= e(str_replace('_', ' ', $res['status'])) ?></span></td>
                        <td>
                            <?php if ($res['bill_number']): ?>
                                <span class="mono"><?= e($res['bill_number']) ?></span><br>
                                $<?= number_format((float) $res['total_amount'], 2) ?>
                                <span class="badge badge-<?= e($res['payment_status']) ?>"><?= e($res['payment_status']) ?></span>
                            <?php endif; ?>
                        </td>
                        <td>
                            <?php if ($res['status'] === 'confirmed'): ?>
                                <form method="post" class="inline-form">
                                    <input type="hidden" name="action" value="reception_transition">
                                    <input type="hidden" name="return_tab" value="reservations">
                                    <input type="hidden" name="reservation_id" value="<?= (int) $res['id'] ?>">
                                    <input type="hidden" name="target_status" value="checked_in">
                                    <button type="submit" class="btn-sm">Check In</button>
                                </form>
                            <?php elseif ($res['status'] === 'checked_in'): ?>
                                <form method="post" class="inline-form">
                                    <input type="hidden" name="action" value="reception_transition">
                                    <input type="hidden" name="return_tab" value="reservations">
                                    <input type="hidden" name="reservation_id" value="<?= (int) $res['id'] ?>">
                                    <input type="hidden" name="target_status" value="checked_out">
                                    <button type="submit" class="btn-sm">Check Out</button>
                                </form>
                            <?php endif; ?>
                            <form method="post" class="inline-form">
                                <input type="hidden" name="action" value="update_reservation_status">
                                <input type="hidden" name="return_tab" value="reservations">
                                <input type="hidden" name="reservation_id" value="<?= (int) $res['id'] ?>">
                                <select name="status">
                                    <?php foreach (Reservation::VALID_STATUSES as $st): ?>
                                        <option value="<?= e($st) ?>" <?= $res['status'] === $st ? 'selected' : '' ?>><?= e($st) ?></option>
                                    <?php endforeach; ?>
                                </select>
                                <button type="submit" class="btn-sm">Update</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </section>
    <?php elseif ($tab === 'bills'): ?>
        <section class="card">
            <h2>Room Bills</h2>
            <table>
                <thead>
                <tr>
                    <th>Bill #</th>
                    <th>Reservation</th>
                    <th>Guest / Room</th>
                    <th>Breakdown</th>
                    <th>Total / Paid</th>
                    <th>Status</th>
                    <th>Record Payment</th>
                </tr>
                </thead>
                <tbody>
                <?php foreach ($bills as $b): ?>
                    <?php $remaining = max(0.0, (float) $b['total_amount'] - (float) $b['paid_amount']); ?>
                    <tr>
                        <td class="mono"><strong><?= e($b['bill_number']) ?></strong></td>
                        <td class="mono"><?= e($b['booking_reference']) ?></td>
                        <td><?= e($b['guest_first_name'] . ' ' . $b['guest_last_name']) ?> (Room <?= e($b['room_number']) ?>)</td>
                        <td>
                            Room: $<?= number_format((float) $b['room_charges'], 2) ?>,
                            Extras: $<?= number_format((float) $b['extras_charges'], 2) ?>,
                            Tax: $<?= number_format((float) $b['tax_amount'], 2) ?>,
                            Disc: -$<?= number_format((float) $b['discount_amount'], 2) ?>
                        </td>
                        <td>
                            <strong>$<?= number_format((float) $b['total_amount'], 2) ?></strong><br>
                            <small>Paid: $<?= number_format((float) $b['paid_amount'], 2) ?></small>
                        </td>
                        <td><span class="badge badge-<?= e($b['payment_status']) ?>"><?= e($b['payment_status']) ?></span></td>
                        <td>
                            <?php if ($remaining > 0): ?>
                                <form method="post" class="inline-form">
                                    <input type="hidden" name="action" value="record_payment">
                                    <input type="hidden" name="return_tab" value="bills">
                                    <input type="hidden" name="bill_id" value="<?= (int) $b['id'] ?>">
                                    <input type="number" step="0.01" min="0.01" max="<?= number_format($remaining, 2, '.', '') ?>" name="amount" value="<?= number_format($remaining, 2, '.', '') ?>" required>
                                    <select name="payment_method">
                                        <?php foreach (RoomBill::VALID_METHODS as $m): ?>
                                            <option value="<?= e($m) ?>"><?= e($m) ?></option>
                                        <?php endforeach; ?>
                                    </select>
                                    <button type="submit" class="btn-sm">Pay</button>
                                </form>
                            <?php else: ?>
                                <small class="mono"><?= e($b['payment_method'] ?? 'settled') ?></small>
                            <?php endif; ?>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </section>
    <?php endif; ?>
</main>
</body>
</html>
