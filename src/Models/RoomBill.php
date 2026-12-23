<?php

declare(strict_types=1);

namespace App\Models;

use InvalidArgumentException;
use PDO;

final class RoomBill
{
    public const VALID_METHODS = ['cash', 'card', 'bank_transfer', 'online'];

    public function __construct(private readonly PDO $db)
    {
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
