<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\TariffCalculator;
use DateTimeImmutable;
use InvalidArgumentException;
use PDO;
use RuntimeException;

final class Reservation
{
    public const VALID_STATUSES = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'];

    /**
     * Strict reception state machine: current_status => allowed next statuses.
     */
    public const ALLOWED_TRANSITIONS = [
        'pending'     => ['confirmed', 'cancelled'],
        'confirmed'   => ['checked_in', 'cancelled'],
        'checked_in'  => ['checked_out'],
        'checked_out' => [],
        'cancelled'   => [],
    ];

    public function __construct(private PDO $db)
    {
    }

    public function all(): array
    {
        $sql = <<<SQL
            SELECT res.*,
                   g.first_name AS guest_first_name,
                   g.last_name AS guest_last_name,
                   g.email AS guest_email,
                   g.phone AS guest_phone,
                   g.vip_status,
                   r.room_number,
                   rt.name AS room_type_name,
                   rt.base_rate,
                   rb.bill_number,
                   rb.room_charges,
                   rb.extras_charges,
                   rb.tax_amount,
                   rb.total_amount,
                   rb.payment_status,
                   rb.issued_at
            FROM reservations res
            INNER JOIN guests g ON g.id = res.guest_id
            INNER JOIN rooms r ON r.id = res.room_id
            INNER JOIN room_types rt ON rt.id = r.room_type_id
            LEFT JOIN room_bills rb ON rb.reservation_id = res.id
            ORDER BY res.check_in_date DESC, res.id DESC
        SQL;
        return $this->db->query($sql)->fetchAll();
    }

    /**
     * Creates a reservation and automatically generates an initial room_bill inside a transaction.
     */
    public function create(array $data): int
    {
        $result = $this->createAtomic($data);
        return $result['reservation_id'];
    }

    /**
     * Atomically locks the database/room row, assigns an available room number (by room_id or room_type_id),
     * locks the requested stay dates, and creates both the reservation and room_bill.
     *
     * @throws InvalidArgumentException on invalid input (HTTP 400)
     * @throws RuntimeException with code 409 when no room is available (HTTP 409)
     */
    public function createAtomic(array $data): array
    {
        if (empty($data['check_in_date']) || empty($data['check_out_date'])) {
            throw new InvalidArgumentException('check_in_date and check_out_date are required.');
        }

        $checkIn = new DateTimeImmutable((string) $data['check_in_date']);
        $checkOut = new DateTimeImmutable((string) $data['check_out_date']);
        $nights = (int) $checkIn->diff($checkOut)->days;

        if ($checkOut <= $checkIn || $nights < 1) {
            throw new InvalidArgumentException('Check-out date must be after check-in date.');
        }

        $inStr = $checkIn->format('Y-m-d');
        $outStr = $checkOut->format('Y-m-d');
        $numGuests = max(1, (int) ($data['num_guests'] ?? 1));
        $mealPlan = (string) ($data['meal_plan'] ?? 'EP');
        $guestId = (int) ($data['guest_id'] ?? 0);
        $roomId = isset($data['room_id']) && $data['room_id'] !== '' ? (int) $data['room_id'] : null;
        $roomTypeId = isset($data['room_type_id']) && $data['room_type_id'] !== '' ? (int) $data['room_type_id'] : null;

        if ($guestId <= 0) {
            throw new InvalidArgumentException('A valid guest_id is required.');
        }
        if ($roomId === null && $roomTypeId === null) {
            throw new InvalidArgumentException('Either room_id or room_type_id is required.');
        }

        $driver = (string) $this->db->getAttribute(PDO::ATTR_DRIVER_NAME);
        $isSqlite = $driver === 'sqlite';

        if ($isSqlite) {
            // Immediate write lock serializes concurrent booking requests in SQLite.
            $this->db->exec('BEGIN IMMEDIATE');
        } else {
            $this->db->beginTransaction();
        }

        try {
            $guestCheck = $this->db->prepare('SELECT id FROM guests WHERE id = :id');
            $guestCheck->execute([':id' => $guestId]);
            if (!$guestCheck->fetchColumn()) {
                throw new InvalidArgumentException("Guest {$guestId} not found.");
            }

            $room = $this->lockAndSelectAvailableRoom($roomId, $roomTypeId, $inStr, $outStr, $numGuests, !$isSqlite);

            $calculator = new TariffCalculator();
            $tariff = $calculator->calculate((float) $room['base_rate'], $inStr, $outStr, $numGuests, $mealPlan);
            $plan = $tariff['selected_plan'];

            $bookingRef = 'RES-' . date('Y') . '-' . random_int(1000, 9999);
            $stmt = $this->db->prepare(
                'INSERT INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
                 VALUES (:ref, :guest_id, :room_id, :check_in, :check_out, :num_guests, :status, :requests)'
            );
            $stmt->execute([
                ':ref' => $bookingRef,
                ':guest_id' => $guestId,
                ':room_id' => (int) $room['id'],
                ':check_in' => $inStr,
                ':check_out' => $outStr,
                ':num_guests' => $numGuests,
                ':status' => 'confirmed',
                ':requests' => trim((string) ($data['special_requests'] ?? '')),
            ]);
            $reservationId = (int) $this->db->lastInsertId();

            $billNumber = 'BILL-' . date('Y') . '-' . random_int(1000, 9999);
            $billStmt = $this->db->prepare(
                "INSERT INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, notes)
                 VALUES (:res_id, :bill_no, :room_charges, :extras_charges, :tax, 0.00, :total, 0.00, 'unpaid', :notes)"
            );
            $billStmt->execute([
                ':res_id' => $reservationId,
                ':bill_no' => $billNumber,
                ':room_charges' => $plan['room_subtotal'],
                ':extras_charges' => $plan['meal_subtotal'],
                ':tax' => $plan['tax_amount'],
                ':total' => $plan['total_amount'],
                ':notes' => "{$nights} night(s), {$numGuests} guest(s), {$plan['meal_plan']} ({$plan['meal_plan_name']})",
            ]);

            if ($isSqlite) {
                $this->db->exec('COMMIT');
            } else {
                $this->db->commit();
            }

            return [
                'reservation_id' => $reservationId,
                'booking_reference' => $bookingRef,
                'status' => 'confirmed',
                'check_in_date' => $inStr,
                'check_out_date' => $outStr,
                'num_guests' => $numGuests,
                'assigned_room' => [
                    'id' => (int) $room['id'],
                    'room_number' => $room['room_number'],
                    'floor' => (int) $room['floor'],
                    'room_type_id' => (int) $room['room_type_id'],
                    'room_type_name' => $room['room_type_name'],
                ],
                'bill' => [
                    'bill_number' => $billNumber,
                    'payment_status' => 'unpaid',
                    'total_amount' => $plan['total_amount'],
                    'tariff' => $tariff,
                ],
            ];
        } catch (\Throwable $e) {
            if ($isSqlite) {
                $this->db->exec('ROLLBACK');
            } elseif ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    private function lockAndSelectAvailableRoom(
        ?int $roomId,
        ?int $roomTypeId,
        string $checkIn,
        string $checkOut,
        int $numGuests,
        bool $useForUpdate
    ): array {
        $forUpdateClause = $useForUpdate ? ' FOR UPDATE' : '';

        if ($roomId !== null) {
            $stmt = $this->db->prepare(
                "SELECT r.id, r.room_number, r.floor, r.status, r.room_type_id,
                        rt.name AS room_type_name, rt.base_rate, rt.max_occupancy
                 FROM rooms r
                 INNER JOIN room_types rt ON rt.id = r.room_type_id
                 WHERE r.id = :id{$forUpdateClause}"
            );
            $stmt->execute([':id' => $roomId]);
            $room = $stmt->fetch();
            if (!$room) {
                throw new InvalidArgumentException("Room {$roomId} does not exist.");
            }
            if ($room['status'] === 'maintenance') {
                throw new RuntimeException("Room {$room['room_number']} is under maintenance.", 409);
            }
            if ($numGuests > (int) $room['max_occupancy']) {
                throw new InvalidArgumentException("Room max occupancy is {$room['max_occupancy']} guest(s).");
            }
            $conflicts = $this->findConflicts($roomId, $checkIn, $checkOut, null, $useForUpdate);
            if ($conflicts !== []) {
                $first = $conflicts[0];
                throw new RuntimeException(
                    "Room {$room['room_number']} is already booked ({$first['booking_reference']}: {$first['check_in_date']} to {$first['check_out_date']}).",
                    409
                );
            }
            return $room;
        }

        $stmt = $this->db->prepare(
            "SELECT r.id, r.room_number, r.floor, r.status, r.room_type_id,
                    rt.name AS room_type_name, rt.base_rate, rt.max_occupancy
             FROM rooms r
             INNER JOIN room_types rt ON rt.id = r.room_type_id
             WHERE r.room_type_id = :type_id
               AND r.status != 'maintenance'
               AND rt.max_occupancy >= :num_guests
               AND NOT EXISTS (
                   SELECT 1 FROM reservations res
                   WHERE res.room_id = r.id
                     AND res.status IN ('pending', 'confirmed', 'checked_in')
                     AND res.check_in_date < :check_out
                     AND res.check_out_date > :check_in
               )
             ORDER BY r.floor ASC, r.room_number ASC
             LIMIT 1{$forUpdateClause}"
        );
        $stmt->execute([
            ':type_id' => $roomTypeId,
            ':num_guests' => $numGuests,
            ':check_in' => $checkIn,
            ':check_out' => $checkOut,
        ]);
        $room = $stmt->fetch();
        if (!$room) {
            throw new RuntimeException(
                'No available room found for the selected room type, guest count, and dates.',
                409
            );
        }
        return $room;
    }

    /**
     * Updates reservation status and keeps the associated room status in sync.
     */
    public function updateStatus(int $reservationId, string $newStatus): void
    {
        if (!in_array($newStatus, self::VALID_STATUSES, true)) {
            throw new InvalidArgumentException("Invalid reservation status: {$newStatus}");
        }

        $this->db->beginTransaction();
        try {
            $stmt = $this->db->prepare('SELECT room_id FROM reservations WHERE id = :id');
            $stmt->execute([':id' => $reservationId]);
            $roomId = (int) $stmt->fetchColumn();

            $upd = $this->db->prepare(
                'UPDATE reservations SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
            );
            $upd->execute([':status' => $newStatus, ':id' => $reservationId]);

            if ($roomId > 0) {
                $roomStatus = match ($newStatus) {
                    'checked_in' => 'occupied',
                    'checked_out' => 'cleaning',
                    'cancelled' => 'available',
                    default => null,
                };
                if ($roomStatus !== null) {
                    $roomUpd = $this->db->prepare(
                        'UPDATE rooms SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
                    );
                    $roomUpd->execute([':status' => $roomStatus, ':id' => $roomId]);
                }
            }

            $this->db->commit();
        } catch (\Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    /**
     * Looks up a reservation by numeric ID or booking_reference.
     */
    public function findByIdOrReference(?int $id, ?string $bookingReference): ?array
    {
        if ($id !== null && $id > 0) {
            $stmt = $this->db->prepare(
                'SELECT res.*, r.room_number, r.status AS room_status,
                        rb.bill_number, rb.total_amount, rb.paid_amount, rb.payment_status
                 FROM reservations res
                 INNER JOIN rooms r ON r.id = res.room_id
                 LEFT JOIN room_bills rb ON rb.reservation_id = res.id
                 WHERE res.id = :id'
            );
            $stmt->execute([':id' => $id]);
            $row = $stmt->fetch();
            return $row ?: null;
        }

        if ($bookingReference !== null && trim($bookingReference) !== '') {
            $stmt = $this->db->prepare(
                'SELECT res.*, r.room_number, r.status AS room_status,
                        rb.bill_number, rb.total_amount, rb.paid_amount, rb.payment_status
                 FROM reservations res
                 INNER JOIN rooms r ON r.id = res.room_id
                 LEFT JOIN room_bills rb ON rb.reservation_id = res.id
                 WHERE UPPER(res.booking_reference) = :ref'
            );
            $stmt->execute([':ref' => strtoupper(trim($bookingReference))]);
            $row = $stmt->fetch();
            return $row ?: null;
        }

        return null;
    }

    /**
     * Enforces the reception state machine (Confirmed -> Checked-In -> Checked-Out)
     * and atomically updates live room occupancy status.
     *
     * @throws InvalidArgumentException on invalid input (HTTP 400)
     * @throws RuntimeException with code 404/409 on missing record or invalid transition
     */
    public function transitionStatus(
        ?int $reservationId,
        ?string $bookingReference,
        string $targetStatus,
        bool $markRoomAvailableOnCheckout = false
    ): array {
        if (!in_array($targetStatus, self::VALID_STATUSES, true)) {
            throw new InvalidArgumentException("Invalid target status: {$targetStatus}");
        }

        $driver = (string) $this->db->getAttribute(PDO::ATTR_DRIVER_NAME);
        $isSqlite = $driver === 'sqlite';

        if ($isSqlite) {
            $this->db->exec('BEGIN IMMEDIATE');
        } else {
            $this->db->beginTransaction();
        }

        try {
            $existing = $this->findByIdOrReference($reservationId, $bookingReference);
            if ($existing === null) {
                throw new RuntimeException('Reservation not found.', 404);
            }

            $currentStatus = (string) $existing['status'];
            $allowed = self::ALLOWED_TRANSITIONS[$currentStatus] ?? [];
            if (!in_array($targetStatus, $allowed, true)) {
                throw new RuntimeException(
                    "Invalid transition from '{$currentStatus}' to '{$targetStatus}' for {$existing['booking_reference']}.",
                    409
                );
            }

            $roomId = (int) $existing['room_id'];
            $roomStatus = (string) $existing['room_status'];
            $newRoomStatus = $roomStatus;

            if ($targetStatus === 'checked_in') {
                if (in_array($roomStatus, ['occupied', 'maintenance'], true)) {
                    throw new RuntimeException(
                        "Cannot check in: Room {$existing['room_number']} is currently '{$roomStatus}'.",
                        409
                    );
                }
                $newRoomStatus = 'occupied';
            } elseif ($targetStatus === 'checked_out') {
                $newRoomStatus = $markRoomAvailableOnCheckout ? 'available' : 'cleaning';
            } elseif ($targetStatus === 'cancelled' && $roomStatus === 'occupied') {
                $newRoomStatus = 'available';
            }

            $updRes = $this->db->prepare(
                'UPDATE reservations SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
            );
            $updRes->execute([':status' => $targetStatus, ':id' => (int) $existing['id']]);

            if ($newRoomStatus !== $roomStatus) {
                $updRoom = $this->db->prepare(
                    'UPDATE rooms SET status = :status, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
                );
                $updRoom->execute([':status' => $newRoomStatus, ':id' => $roomId]);
            }

            if ($isSqlite) {
                $this->db->exec('COMMIT');
            } else {
                $this->db->commit();
            }

            return [
                'reservation_id' => (int) $existing['id'],
                'booking_reference' => $existing['booking_reference'],
                'previous_status' => $currentStatus,
                'status' => $targetStatus,
                'room' => [
                    'id' => $roomId,
                    'room_number' => $existing['room_number'],
                    'previous_status' => $roomStatus,
                    'status' => $newRoomStatus,
                ],
                'bill' => [
                    'bill_number' => $existing['bill_number'],
                    'total_amount' => $existing['total_amount'] !== null ? (float) $existing['total_amount'] : null,
                    'paid_amount' => $existing['paid_amount'] !== null ? (float) $existing['paid_amount'] : null,
                    'payment_status' => $existing['payment_status'],
                ],
            ];
        } catch (\Throwable $e) {
            if ($isSqlite) {
                $this->db->exec('ROLLBACK');
            } elseif ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    /**
     * Returns live room occupancy counts grouped by room status.
     */
    public function getLiveOccupancySummary(): array
    {
        $rows = $this->db->query(
            'SELECT status, COUNT(*) AS count FROM rooms GROUP BY status'
        )->fetchAll();

        $summary = [
            'available' => 0,
            'occupied' => 0,
            'cleaning' => 0,
            'maintenance' => 0,
            'total' => 0,
        ];
        foreach ($rows as $row) {
            $st = (string) $row['status'];
            $cnt = (int) $row['count'];
            if (array_key_exists($st, $summary)) {
                $summary[$st] = $cnt;
            }
            $summary['total'] += $cnt;
        }
        return $summary;
    }

    public function findConflicts(
        int $roomId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null,
        bool $forUpdate = false
    ): array {
        $excludeClause = $excludeReservationId !== null ? 'AND res.id != :exclude_id' : '';
        $lockClause = $forUpdate ? ' FOR UPDATE' : '';
        $stmt = $this->db->prepare(
            "SELECT res.id, res.booking_reference, res.check_in_date, res.check_out_date, res.status,
                    g.first_name, g.last_name
             FROM reservations res
             INNER JOIN guests g ON g.id = res.guest_id
             WHERE res.room_id = :room_id
               AND res.status IN ('pending', 'confirmed', 'checked_in')
               {$excludeClause}
               AND res.check_in_date < :check_out
               AND res.check_out_date > :check_in
             ORDER BY res.check_in_date ASC{$lockClause}"
        );
        $params = [
            ':room_id' => $roomId,
            ':check_in' => $checkIn,
            ':check_out' => $checkOut,
        ];
        if ($excludeReservationId !== null) {
            $params[':exclude_id'] = $excludeReservationId;
        }
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    private function hasDateConflict(
        int $roomId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): bool {
        return $this->findConflicts($roomId, $checkIn, $checkOut, $excludeReservationId) !== [];
    }
}
