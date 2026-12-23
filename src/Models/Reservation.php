<?php

declare(strict_types=1);

namespace App\Models;

use DateTimeImmutable;
use InvalidArgumentException;
use PDO;

final class Reservation
{
    public const VALID_STATUSES = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'];
    private const TAX_RATE = 0.12;

    public function __construct(private readonly PDO $db)
    {
    }

    public function all(): array
    {
        $sql = <<<SQL
            SELECT res.*,
                   g.first_name AS guest_first_name,
                   g.last_name AS guest_last_name,
                   g.email AS guest_email,
                   g.vip_status,
                   r.room_number,
                   rt.name AS room_type_name,
                   rt.base_rate,
                   rb.bill_number,
                   rb.total_amount,
                   rb.payment_status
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
        $checkIn = new DateTimeImmutable((string) $data['check_in_date']);
        $checkOut = new DateTimeImmutable((string) $data['check_out_date']);
        $nights = (int) $checkIn->diff($checkOut)->days;

        if ($checkOut <= $checkIn || $nights < 1) {
            throw new InvalidArgumentException('Check-out date must be after check-in date.');
        }

        $roomId = (int) $data['room_id'];
        if ($this->hasDateConflict($roomId, $checkIn->format('Y-m-d'), $checkOut->format('Y-m-d'))) {
            throw new InvalidArgumentException('Selected room is already booked for those dates.');
        }

        $this->db->beginTransaction();
        try {
            $bookingRef = 'RES-' . date('Y') . '-' . random_int(1000, 9999);
            $stmt = $this->db->prepare(
                'INSERT INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
                 VALUES (:ref, :guest_id, :room_id, :check_in, :check_out, :num_guests, :status, :requests)'
            );
            $stmt->execute([
                ':ref' => $bookingRef,
                ':guest_id' => (int) $data['guest_id'],
                ':room_id' => $roomId,
                ':check_in' => $checkIn->format('Y-m-d'),
                ':check_out' => $checkOut->format('Y-m-d'),
                ':num_guests' => max(1, (int) ($data['num_guests'] ?? 1)),
                ':status' => 'confirmed',
                ':requests' => trim((string) ($data['special_requests'] ?? '')),
            ]);
            $reservationId = (int) $this->db->lastInsertId();

            $rateStmt = $this->db->prepare(
                'SELECT rt.base_rate FROM rooms r INNER JOIN room_types rt ON rt.id = r.room_type_id WHERE r.id = :id'
            );
            $rateStmt->execute([':id' => $roomId]);
            $baseRate = (float) ($rateStmt->fetchColumn() ?: 0);

            $roomCharges = round($baseRate * $nights, 2);
            $taxAmount = round($roomCharges * self::TAX_RATE, 2);
            $totalAmount = round($roomCharges + $taxAmount, 2);

            $billStmt = $this->db->prepare(
                'INSERT INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, notes)
                 VALUES (:res_id, :bill_no, :room_charges, 0.00, :tax, 0.00, :total, 0.00, \'unpaid\', :notes)'
            );
            $billStmt->execute([
                ':res_id' => $reservationId,
                ':bill_no' => 'BILL-' . date('Y') . '-' . random_int(1000, 9999),
                ':room_charges' => $roomCharges,
                ':tax' => $taxAmount,
                ':total' => $totalAmount,
                ':notes' => "{$nights} night(s) @ $" . number_format($baseRate, 2) . '/night',
            ]);

            $this->db->commit();
            return $reservationId;
        } catch (\Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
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

    private function hasDateConflict(int $roomId, string $checkIn, string $checkOut): bool
    {
        $stmt = $this->db->prepare(
            "SELECT COUNT(*) FROM reservations
             WHERE room_id = :room_id
               AND status NOT IN ('cancelled', 'checked_out')
               AND check_in_date < :check_out
               AND check_out_date > :check_in"
        );
        $stmt->execute([
            ':room_id' => $roomId,
            ':check_in' => $checkIn,
            ':check_out' => $checkOut,
        ]);
        return (int) $stmt->fetchColumn() > 0;
    }
}
