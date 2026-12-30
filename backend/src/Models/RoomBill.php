<?php

declare(strict_types=1);

namespace App\Models;

use InvalidArgumentException;
use PDO;

final class RoomBill
{
    public const VALID_METHODS = ['cash', 'card', 'bank_transfer', 'online'];
    public const VALID_CATEGORIES = ['room_service', 'laundry', 'spa', 'minibar', 'transport', 'other'];

    public function __construct(private readonly PDO $db)
    {
        $this->ensureFolioChargesTable();
    }

    public function ensureFolioChargesTable(): void
    {
        $driver = (string) $this->db->getAttribute(PDO::ATTR_DRIVER_NAME);
        if ($driver === 'mysql') {
            $this->db->exec(<<<SQL
                CREATE TABLE IF NOT EXISTS folio_charges (
                    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                    reservation_id BIGINT UNSIGNED NOT NULL,
                    category ENUM('room_service', 'laundry', 'spa', 'minibar', 'transport', 'other') NOT NULL DEFAULT 'room_service',
                    description VARCHAR(200) NOT NULL,
                    amount DECIMAL(10, 2) NOT NULL,
                    quantity INT UNSIGNED NOT NULL DEFAULT 1,
                    line_total DECIMAL(10, 2) NOT NULL,
                    charged_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_folio_charges_res (reservation_id),
                    CONSTRAINT fk_folio_charges_reservation
                        FOREIGN KEY (reservation_id) REFERENCES reservations(id)
                        ON UPDATE CASCADE
                        ON DELETE CASCADE
                ) ENGINE=InnoDB;
            SQL);
            return;
        }

        $this->db->exec(<<<SQL
            CREATE TABLE IF NOT EXISTS folio_charges (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reservation_id INTEGER NOT NULL,
                category VARCHAR(40) NOT NULL DEFAULT 'room_service'
                    CHECK (category IN ('room_service', 'laundry', 'spa', 'minibar', 'transport', 'other')),
                description VARCHAR(200) NOT NULL,
                amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
                quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
                line_total DECIMAL(10, 2) NOT NULL CHECK (line_total > 0),
                charged_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (reservation_id) REFERENCES reservations(id)
                    ON UPDATE CASCADE
                    ON DELETE CASCADE
            );
        SQL);
    }

    public function all(): array
    {
        $sql = <<<SQL
            SELECT rb.*,
                   res.booking_reference,
                   res.check_in_date,
                   res.check_out_date,
                   g.first_name AS guest_first_name,
                   g.last_name AS guest_last_name,
                   r.room_number
            FROM room_bills rb
            INNER JOIN reservations res ON res.id = rb.reservation_id
            INNER JOIN guests g ON g.id = res.guest_id
            INNER JOIN rooms r ON r.id = res.room_id
            ORDER BY rb.issued_at DESC, rb.id DESC
        SQL;
        return $this->db->query($sql)->fetchAll();
    }

    public function getFolioInvoice(?int $reservationId = null, ?string $bookingReference = null): array
    {
        $sql = <<<SQL
            SELECT res.id AS reservation_id,
                   res.booking_reference,
                   res.check_in_date,
                   res.check_out_date,
                   res.num_guests,
                   res.status AS reservation_status,
                   g.first_name AS guest_first_name,
                   g.last_name AS guest_last_name,
                   g.email AS guest_email,
                   g.phone AS guest_phone,
                   r.room_number,
                   rt.name AS room_type_name,
                   rt.base_rate,
                   rb.id AS bill_id,
                   rb.bill_number,
                   rb.room_charges,
                   rb.extras_charges,
                   rb.tax_amount,
                   rb.discount_amount,
                   rb.total_amount,
                   rb.paid_amount,
                   rb.payment_status,
                   rb.payment_method,
                   rb.issued_at,
                   rb.notes
            FROM reservations res
            INNER JOIN guests g ON g.id = res.guest_id
            INNER JOIN rooms r ON r.id = res.room_id
            INNER JOIN room_types rt ON rt.id = r.room_type_id
            LEFT JOIN room_bills rb ON rb.reservation_id = res.id
        SQL;

        if ($reservationId !== null && $reservationId > 0) {
            $sql .= ' WHERE res.id = :res_id LIMIT 1';
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':res_id' => $reservationId]);
        } elseif ($bookingReference !== null && trim($bookingReference) !== '') {
            $sql .= ' WHERE UPPER(res.booking_reference) = :ref LIMIT 1';
            $stmt = $this->db->prepare($sql);
            $stmt->execute([':ref' => strtoupper(trim($bookingReference))]);
        } else {
            throw new InvalidArgumentException('reservation_id or booking_reference is required.');
        }

        $row = $stmt->fetch();
        if (!$row) {
            throw new InvalidArgumentException('Reservation not found.');
        }

        $resId = (int) $row['reservation_id'];
        $chargesStmt = $this->db->prepare(
            'SELECT id, category, description, amount, quantity, line_total, charged_at
             FROM folio_charges
             WHERE reservation_id = :res_id
             ORDER BY id ASC'
        );
        $chargesStmt->execute([':res_id' => $resId]);
        $charges = $chargesStmt->fetchAll();

        $nights = 1;
        if (!empty($row['check_in_date']) && !empty($row['check_out_date'])) {
            $diff = (int) (new \DateTimeImmutable($row['check_in_date']))
                ->diff(new \DateTimeImmutable($row['check_out_date']))->days;
            $nights = max(1, $diff);
        }

        $baseRate = (float) $row['base_rate'];
        $roomCharges = (float) ($row['room_charges'] ?? ($baseRate * $nights));
        $itemizedExtras = array_reduce(
            $charges,
            static fn(float $sum, array $c): float => $sum + (float) $c['line_total'],
            0.0
        );
        $extrasCharges = $charges !== [] ? round($itemizedExtras, 2) : round((float) ($row['extras_charges'] ?? 0), 2);
        $discountAmount = round((float) ($row['discount_amount'] ?? 0), 2);
        $taxableSubtotal = max(0.0, round($roomCharges + $extrasCharges - $discountAmount, 2));

        $gstRate = $baseRate >= 7500 ? 0.18 : 0.12;
        $cgstRate = $gstRate / 2;
        $sgstRate = $gstRate / 2;
        $cgstAmount = round($taxableSubtotal * $cgstRate, 2);
        $sgstAmount = round($taxableSubtotal * $sgstRate, 2);
        $totalGst = round($cgstAmount + $sgstAmount, 2);
        $grandTotal = round($taxableSubtotal + $totalGst, 2);
        $paidAmount = round((float) ($row['paid_amount'] ?? 0), 2);
        $balanceDue = max(0.0, round($grandTotal - $paidAmount, 2));

        return [
            'reservation_id' => $resId,
            'booking_reference' => $row['booking_reference'],
            'bill_id' => $row['bill_id'] ? (int) $row['bill_id'] : null,
            'bill_number' => $row['bill_number'],
            'issued_at' => $row['issued_at'],
            'guest' => [
                'name' => trim($row['guest_first_name'] . ' ' . $row['guest_last_name']),
                'email' => $row['guest_email'],
                'phone' => $row['guest_phone'],
            ],
            'stay' => [
                'room_number' => $row['room_number'],
                'room_type' => $row['room_type_name'],
                'base_rate' => $baseRate,
                'check_in' => $row['check_in_date'],
                'check_out' => $row['check_out_date'],
                'nights' => $nights,
                'num_guests' => (int) $row['num_guests'],
                'status' => $row['reservation_status'],
            ],
            'extra_charges' => array_map(static fn(array $c): array => [
                'id' => (int) $c['id'],
                'category' => $c['category'],
                'description' => $c['description'],
                'amount' => (float) $c['amount'],
                'quantity' => (int) $c['quantity'],
                'line_total' => (float) $c['line_total'],
                'charged_at' => $c['charged_at'],
            ], $charges),
            'gst_invoice' => [
                'room_charges' => round($roomCharges, 2),
                'extras_charges' => $extrasCharges,
                'discount_amount' => $discountAmount,
                'taxable_subtotal' => $taxableSubtotal,
                'gst_rate_pct' => (int) round($gstRate * 100),
                'cgst_rate_pct' => round($cgstRate * 100, 1),
                'sgst_rate_pct' => round($sgstRate * 100, 1),
                'cgst_amount' => $cgstAmount,
                'sgst_amount' => $sgstAmount,
                'total_gst' => $totalGst,
                'grand_total' => $grandTotal,
                'paid_amount' => $paidAmount,
                'balance_due' => $balanceDue,
                'payment_status' => $row['payment_status'] ?? 'unpaid',
            ],
        ];
    }

    public function addCharge(
        int $reservationId,
        string $category,
        string $description,
        float $amount,
        int $quantity = 1
    ): array {
        $cat = strtolower(trim($category));
        if (!in_array($cat, self::VALID_CATEGORIES, true)) {
            throw new InvalidArgumentException(
                'Invalid charge category. Allowed: ' . implode(', ', self::VALID_CATEGORIES)
            );
        }
        $desc = trim($description);
        if ($desc === '') {
            throw new InvalidArgumentException('Charge description is required.');
        }
        if ($amount <= 0) {
            throw new InvalidArgumentException('Charge amount must be greater than zero.');
        }
        if ($quantity < 1) {
            throw new InvalidArgumentException('Quantity must be at least 1.');
        }

        $lineTotal = round($amount * $quantity, 2);
        $stmt = $this->db->prepare(
            'INSERT INTO folio_charges (reservation_id, category, description, amount, quantity, line_total)
             VALUES (:res_id, :cat, :desc, :amt, :qty, :line_total)'
        );
        $stmt->execute([
            ':res_id' => $reservationId,
            ':cat' => $cat,
            ':desc' => $desc,
            ':amt' => round($amount, 2),
            ':qty' => $quantity,
            ':line_total' => $lineTotal,
        ]);

        $this->recalculateBill($reservationId);
        return $this->getFolioInvoice($reservationId);
    }

    public function deleteCharge(int $chargeId): array
    {
        $stmt = $this->db->prepare('SELECT reservation_id FROM folio_charges WHERE id = :id');
        $stmt->execute([':id' => $chargeId]);
        $resId = (int) $stmt->fetchColumn();
        if ($resId <= 0) {
            throw new InvalidArgumentException('Charge item not found.');
        }

        $del = $this->db->prepare('DELETE FROM folio_charges WHERE id = :id');
        $del->execute([':id' => $chargeId]);

        $this->recalculateBill($resId);
        return $this->getFolioInvoice($resId);
    }

    private function recalculateBill(int $reservationId): void
    {
        $invoice = $this->getFolioInvoice($reservationId);
        $gst = $invoice['gst_invoice'];
        if ($invoice['bill_id'] !== null) {
            $upd = $this->db->prepare(
                'UPDATE room_bills
                 SET extras_charges = :extras,
                     tax_amount = :tax,
                     total_amount = :total,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = :bill_id'
            );
            $upd->execute([
                ':extras' => $gst['extras_charges'],
                ':tax' => $gst['total_gst'],
                ':total' => $gst['grand_total'],
                ':bill_id' => $invoice['bill_id'],
            ]);
        }
    }

    public function recordPayment(int $billId, float $amount, string $method): void
    {
        if ($amount <= 0) {
            throw new InvalidArgumentException('Payment amount must be greater than zero.');
        }
        if (!in_array($method, self::VALID_METHODS, true)) {
            throw new InvalidArgumentException("Invalid payment method: {$method}");
        }

        $stmt = $this->db->prepare('SELECT total_amount, paid_amount FROM room_bills WHERE id = :id');
        $stmt->execute([':id' => $billId]);
        $bill = $stmt->fetch();
        if (!$bill) {
            throw new InvalidArgumentException('Bill not found.');
        }

        $newPaid = min((float) $bill['total_amount'], round((float) $bill['paid_amount'] + $amount, 2));
        $status = $newPaid >= (float) $bill['total_amount'] ? 'paid' : 'partial';
        $paidAt = $status === 'paid' ? date('Y-m-d H:i:s') : null;

        $upd = $this->db->prepare(
            'UPDATE room_bills
             SET paid_amount = :paid_amount,
                 payment_status = :payment_status,
                 payment_method = :payment_method,
                 paid_at = COALESCE(:paid_at, paid_at),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = :id'
        );
        $upd->execute([
            ':paid_amount' => $newPaid,
            ':payment_status' => $status,
            ':payment_method' => $method,
            ':paid_at' => $paidAt,
            ':id' => $billId,
        ]);
    }
}
