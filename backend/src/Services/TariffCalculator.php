<?php

declare(strict_types=1);

namespace App\Services;

use DateTimeImmutable;
use InvalidArgumentException;

/**
 * Calculates dynamic night-count and meal-plan room tariffs.
 */
final class TariffCalculator
{
    public const TAX_RATE = 0.12;

    /**
     * Per-guest, per-night meal plan supplements (USD).
     */
    public const MEAL_PLANS = [
        'EP'  => ['name' => 'European Plan (Room Only)', 'rate' => 0.00],
        'CP'  => ['name' => 'Continental Plan (Bed & Breakfast)', 'rate' => 25.00],
        'MAP' => ['name' => 'Modified American Plan (Half Board)', 'rate' => 55.00],
        'AP'  => ['name' => 'American Plan (Full Board)', 'rate' => 80.00],
        'AI'  => ['name' => 'All-Inclusive Resort Plan', 'rate' => 120.00],
    ];

    public function calculate(
        float $baseRate,
        string $checkIn,
        string $checkOut,
        int $guests = 1,
        string $mealPlan = 'EP'
    ): array {
        $inDate = new DateTimeImmutable($checkIn);
        $outDate = new DateTimeImmutable($checkOut);
        $nights = (int) $inDate->diff($outDate)->days;

        if ($outDate <= $inDate || $nights < 1) {
            throw new InvalidArgumentException('check_out must be after check_in (at least 1 night).');
        }
        if ($guests < 1) {
            throw new InvalidArgumentException('guests must be at least 1.');
        }

        $planCode = strtoupper(trim($mealPlan));
        if (!isset(self::MEAL_PLANS[$planCode])) {
            throw new InvalidArgumentException(
                'Invalid meal_plan. Allowed values: ' . implode(', ', array_keys(self::MEAL_PLANS))
            );
        }

        $selected = $this->computeForPlan($baseRate, $nights, $guests, $planCode);

        $options = [];
        foreach (array_keys(self::MEAL_PLANS) as $code) {
            $options[] = $this->computeForPlan($baseRate, $nights, $guests, $code);
        }

        return [
            'check_in' => $inDate->format('Y-m-d'),
            'check_out' => $outDate->format('Y-m-d'),
            'nights' => $nights,
            'guests' => $guests,
            'tax_rate' => self::TAX_RATE,
            'selected_plan' => $selected,
            'meal_plan_options' => $options,
        ];
    }

    private function computeForPlan(float $baseRate, int $nights, int $guests, string $planCode): array
    {
        $plan = self::MEAL_PLANS[$planCode];
        $roomSubtotal = round($baseRate * $nights, 2);
        $mealSubtotal = round($plan['rate'] * $guests * $nights, 2);
        $subtotal = round($roomSubtotal + $mealSubtotal, 2);
        $taxAmount = round($subtotal * self::TAX_RATE, 2);
        $totalAmount = round($subtotal + $taxAmount, 2);

        return [
            'meal_plan' => $planCode,
            'meal_plan_name' => $plan['name'],
            'base_rate_per_night' => round($baseRate, 2),
            'meal_rate_per_guest_night' => $plan['rate'],
            'room_subtotal' => $roomSubtotal,
            'meal_subtotal' => $mealSubtotal,
            'subtotal' => $subtotal,
            'tax_amount' => $taxAmount,
            'total_amount' => $totalAmount,
            'effective_nightly_rate' => round($totalAmount / $nights, 2),
        ];
    }
}
