<?php

declare(strict_types=1);

namespace App\Models;

use DateTimeImmutable;
use InvalidArgumentException;
use PDO;

/**
 * Day 18: Occupancy Rate, RevPAR, and Category-Wise Room Revenue SQL Analytics.
 */
final class Analytics
{
    private bool $isSqlite;

    public function __construct(private PDO $db)
    {
        $driver = (string) $this->db->getAttribute(PDO::ATTR_DRIVER_NAME);
        $this->isSqlite = $driver === 'sqlite';
    }

    /**
     * Validates a YYYY-MM-DD date range and returns [startDate, endDate, numDays].
     *
     * @return array{0: string, 1: string, 2: int}
     */
    public function validateDateRange(string $startDate, string $endDate): array
    {
        $start = DateTimeImmutable::createFromFormat('!Y-m-d', $startDate);
        $end = DateTimeImmutable::createFromFormat('!Y-m-d', $endDate);

        if (!$start || $start->format('Y-m-d') !== $startDate) {
            throw new InvalidArgumentException('start_date must be a valid YYYY-MM-DD date.');
        }
        if (!$end || $end->format('Y-m-d') !== $endDate) {
            throw new InvalidArgumentException('end_date must be a valid YYYY-MM-DD date.');
        }
        if ($end < $start) {
            throw new InvalidArgumentException('end_date must be on or after start_date.');
        }

        $numDays = (int) $start->diff($end)->days + 1;
        if ($numDays > 366) {
            throw new InvalidArgumentException('Date range cannot exceed 366 days.');
        }

        return [$startDate, $endDate, $numDays];
    }

    /**
     * Computes daily occupancy percentage, ADR, and RevPAR for each day in [startDate, endDate].
     */
    public function getDailyOccupancyAndRevpar(string $startDate, string $endDate): array
    {
        [$start, $end] = $this->validateDateRange($startDate, $endDate);

        if ($this->isSqlite) {
            $sql = <<<SQL
                WITH RECURSIVE calendar_days(day) AS (
                    SELECT date(:start_date)
                    UNION ALL
                    SELECT date(day, '+1 day')
                    FROM calendar_days
                    WHERE day < date(:end_date)
                ),
                inventory AS (
                    SELECT COUNT(*) AS total_rooms
                    FROM rooms
                    WHERE status != 'maintenance'
                ),
                daily_stays AS (
                    SELECT
                        c.day,
                        res.room_id,
                        CASE
                            WHEN rb.room_charges IS NOT NULL AND rb.room_charges > 0
                                THEN rb.room_charges * 1.0 / MAX(1, CAST(julianday(res.check_out_date) - julianday(res.check_in_date) AS INTEGER))
                            ELSE rt.base_rate
                        END AS nightly_room_revenue
                    FROM calendar_days c
                    LEFT JOIN reservations res
                        ON res.status IN ('confirmed', 'checked_in', 'checked_out')
                       AND res.check_in_date <= c.day
                       AND res.check_out_date > c.day
                    LEFT JOIN rooms r ON r.id = res.room_id
                    LEFT JOIN room_types rt ON rt.id = r.room_type_id
                    LEFT JOIN room_bills rb ON rb.reservation_id = res.id
                )
                SELECT
                    ds.day AS date,
                    inv.total_rooms,
                    COUNT(DISTINCT ds.room_id) AS occupied_rooms,
                    ROUND(
                        CASE WHEN inv.total_rooms > 0
                            THEN (COUNT(DISTINCT ds.room_id) * 100.0) / inv.total_rooms
                            ELSE 0.0
                        END,
                        2
                    ) AS occupancy_percentage,
                    ROUND(COALESCE(SUM(ds.nightly_room_revenue), 0.0), 2) AS room_revenue,
                    ROUND(
                        CASE WHEN COUNT(DISTINCT ds.room_id) > 0
                            THEN COALESCE(SUM(ds.nightly_room_revenue), 0.0) / COUNT(DISTINCT ds.room_id)
                            ELSE 0.0
                        END,
                        2
                    ) AS adr,
                    ROUND(
                        CASE WHEN inv.total_rooms > 0
                            THEN COALESCE(SUM(ds.nightly_room_revenue), 0.0) / inv.total_rooms
                            ELSE 0.0
                        END,
                        2
                    ) AS revpar
                FROM daily_stays ds
                CROSS JOIN inventory inv
                GROUP BY ds.day, inv.total_rooms
                ORDER BY ds.day ASC
            SQL;
        } else {
            $sql = <<<SQL
                WITH RECURSIVE calendar_days(day) AS (
                    SELECT CAST(:start_date AS DATE)
                    UNION ALL
                    SELECT DATE_ADD(day, INTERVAL 1 DAY)
                    FROM calendar_days
                    WHERE day < CAST(:end_date AS DATE)
                ),
                inventory AS (
                    SELECT COUNT(*) AS total_rooms
                    FROM rooms
                    WHERE status != 'maintenance'
                ),
                daily_stays AS (
                    SELECT
                        c.day,
                        res.room_id,
                        CASE
                            WHEN rb.room_charges IS NOT NULL AND rb.room_charges > 0
                                THEN rb.room_charges / GREATEST(1, DATEDIFF(res.check_out_date, res.check_in_date))
                            ELSE rt.base_rate
                        END AS nightly_room_revenue
                    FROM calendar_days c
                    LEFT JOIN reservations res
                        ON res.status IN ('confirmed', 'checked_in', 'checked_out')
                       AND res.check_in_date <= c.day
                       AND res.check_out_date > c.day
                    LEFT JOIN rooms r ON r.id = res.room_id
                    LEFT JOIN room_types rt ON rt.id = r.room_type_id
                    LEFT JOIN room_bills rb ON rb.reservation_id = res.id
                )
                SELECT
                    DATE_FORMAT(ds.day, '%Y-%m-%d') AS date,
                    inv.total_rooms,
                    COUNT(DISTINCT ds.room_id) AS occupied_rooms,
                    ROUND(
                        CASE WHEN inv.total_rooms > 0
                            THEN (COUNT(DISTINCT ds.room_id) * 100.0) / inv.total_rooms
                            ELSE 0.0
                        END,
                        2
                    ) AS occupancy_percentage,
                    ROUND(COALESCE(SUM(ds.nightly_room_revenue), 0.0), 2) AS room_revenue,
                    ROUND(
                        CASE WHEN COUNT(DISTINCT ds.room_id) > 0
                            THEN COALESCE(SUM(ds.nightly_room_revenue), 0.0) / COUNT(DISTINCT ds.room_id)
                            ELSE 0.0
                        END,
                        2
                    ) AS adr,
                    ROUND(
                        CASE WHEN inv.total_rooms > 0
                            THEN COALESCE(SUM(ds.nightly_room_revenue), 0.0) / inv.total_rooms
                            ELSE 0.0
                        END,
                        2
                    ) AS revpar
                FROM daily_stays ds
                CROSS JOIN inventory inv
                GROUP BY ds.day, inv.total_rooms
                ORDER BY ds.day ASC
            SQL;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            ':start_date' => $start,
            ':end_date' => $end,
        ]);

        return array_map(static function (array $row): array {
            return [
                'date' => (string) $row['date'],
                'total_rooms' => (int) $row['total_rooms'],
                'occupied_rooms' => (int) $row['occupied_rooms'],
                'occupancy_percentage' => (float) $row['occupancy_percentage'],
                'room_revenue' => (float) $row['room_revenue'],
                'adr' => (float) $row['adr'],
                'revpar' => (float) $row['revpar'],
            ];
        }, $stmt->fetchAll());
    }

    /**
     * Computes room revenue, extras revenue, occupancy %, ADR, and RevPAR grouped by room category.
     */
    public function getCategoryWiseRevenue(string $startDate, string $endDate): array
    {
        [$start, $end] = $this->validateDateRange($startDate, $endDate);

        if ($this->isSqlite) {
            $sql = <<<SQL
                WITH period AS (
                    SELECT
                        date(:start_date) AS start_date,
                        date(:end_date) AS end_date,
                        date(:end_date, '+1 day') AS end_exclusive,
                        MAX(1, CAST(julianday(date(:end_date)) - julianday(date(:start_date)) + 1 AS INTEGER)) AS num_days
                ),
                category_inventory AS (
                    SELECT
                        rt.id AS room_type_id,
                        rt.code,
                        rt.name,
                        rt.base_rate,
                        COUNT(CASE WHEN r.status != 'maintenance' THEN 1 END) AS operational_rooms,
                        COUNT(r.id) AS total_rooms
                    FROM room_types rt
                    LEFT JOIN rooms r ON r.room_type_id = rt.id
                    GROUP BY rt.id, rt.code, rt.name, rt.base_rate
                ),
                category_stays AS (
                    SELECT
                        r.room_type_id,
                        res.id AS reservation_id,
                        MAX(0, CAST(
                            julianday(MIN(res.check_out_date, p.end_exclusive))
                            - julianday(MAX(res.check_in_date, p.start_date))
                            AS INTEGER
                        )) AS nights_in_period,
                        MAX(1, CAST(julianday(res.check_out_date) - julianday(res.check_in_date) AS INTEGER)) AS total_stay_nights,
                        CASE
                            WHEN rb.room_charges IS NOT NULL AND rb.room_charges > 0
                                THEN rb.room_charges * 1.0 / MAX(1, CAST(julianday(res.check_out_date) - julianday(res.check_in_date) AS INTEGER))
                            ELSE rt.base_rate
                        END AS nightly_rate,
                        COALESCE(rb.extras_charges, 0.0) AS extras_charges
                    FROM period p
                    INNER JOIN reservations res
                        ON res.status IN ('confirmed', 'checked_in', 'checked_out')
                       AND res.check_in_date < p.end_exclusive
                       AND res.check_out_date > p.start_date
                    INNER JOIN rooms r ON r.id = res.room_id
                    INNER JOIN room_types rt ON rt.id = r.room_type_id
                    LEFT JOIN room_bills rb ON rb.reservation_id = res.id
                )
                SELECT
                    ci.room_type_id,
                    ci.code AS category_code,
                    ci.name AS category_name,
                    ci.base_rate,
                    ci.total_rooms,
                    ci.operational_rooms,
                    COUNT(cs.reservation_id) AS reservation_count,
                    COALESCE(SUM(cs.nights_in_period), 0) AS room_nights_sold,
                    ROUND(COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0), 2) AS room_revenue,
                    ROUND(COALESCE(SUM(cs.extras_charges * (cs.nights_in_period * 1.0 / cs.total_stay_nights)), 0.0), 2) AS extras_revenue,
                    ROUND(
                        COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0)
                        + COALESCE(SUM(cs.extras_charges * (cs.nights_in_period * 1.0 / cs.total_stay_nights)), 0.0),
                        2
                    ) AS total_revenue,
                    ROUND(
                        CASE WHEN (ci.operational_rooms * p.num_days) > 0
                            THEN (COALESCE(SUM(cs.nights_in_period), 0) * 100.0) / (ci.operational_rooms * p.num_days)
                            ELSE 0.0
                        END,
                        2
                    ) AS occupancy_percentage,
                    ROUND(
                        CASE WHEN COALESCE(SUM(cs.nights_in_period), 0) > 0
                            THEN COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0) / SUM(cs.nights_in_period)
                            ELSE 0.0
                        END,
                        2
                    ) AS adr,
                    ROUND(
                        CASE WHEN (ci.operational_rooms * p.num_days) > 0
                            THEN COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0) / (ci.operational_rooms * p.num_days)
                            ELSE 0.0
                        END,
                        2
                    ) AS revpar
                FROM category_inventory ci
                CROSS JOIN period p
                LEFT JOIN category_stays cs ON cs.room_type_id = ci.room_type_id
                GROUP BY ci.room_type_id, ci.code, ci.name, ci.base_rate, ci.total_rooms, ci.operational_rooms, p.num_days
                ORDER BY room_revenue DESC, ci.base_rate DESC
            SQL;
        } else {
            $sql = <<<SQL
                WITH bounds AS (
                    SELECT
                        CAST(:start_date AS DATE) AS start_date,
                        CAST(:end_date AS DATE) AS end_date
                ),
                period AS (
                    SELECT
                        start_date,
                        end_date,
                        DATE_ADD(end_date, INTERVAL 1 DAY) AS end_exclusive,
                        GREATEST(1, DATEDIFF(end_date, start_date) + 1) AS num_days
                    FROM bounds
                ),
                category_inventory AS (
                    SELECT
                        rt.id AS room_type_id,
                        rt.code,
                        rt.name,
                        rt.base_rate,
                        COUNT(CASE WHEN r.status != 'maintenance' THEN 1 END) AS operational_rooms,
                        COUNT(r.id) AS total_rooms
                    FROM room_types rt
                    LEFT JOIN rooms r ON r.room_type_id = rt.id
                    GROUP BY rt.id, rt.code, rt.name, rt.base_rate
                ),
                category_stays AS (
                    SELECT
                        r.room_type_id,
                        res.id AS reservation_id,
                        GREATEST(0, DATEDIFF(
                            LEAST(res.check_out_date, p.end_exclusive),
                            GREATEST(res.check_in_date, p.start_date)
                        )) AS nights_in_period,
                        GREATEST(1, DATEDIFF(res.check_out_date, res.check_in_date)) AS total_stay_nights,
                        CASE
                            WHEN rb.room_charges IS NOT NULL AND rb.room_charges > 0
                                THEN rb.room_charges / GREATEST(1, DATEDIFF(res.check_out_date, res.check_in_date))
                            ELSE rt.base_rate
                        END AS nightly_rate,
                        COALESCE(rb.extras_charges, 0.0) AS extras_charges
                    FROM period p
                    INNER JOIN reservations res
                        ON res.status IN ('confirmed', 'checked_in', 'checked_out')
                       AND res.check_in_date < p.end_exclusive
                       AND res.check_out_date > p.start_date
                    INNER JOIN rooms r ON r.id = res.room_id
                    INNER JOIN room_types rt ON rt.id = r.room_type_id
                    LEFT JOIN room_bills rb ON rb.reservation_id = res.id
                )
                SELECT
                    ci.room_type_id,
                    ci.code AS category_code,
                    ci.name AS category_name,
                    ci.base_rate,
                    ci.total_rooms,
                    ci.operational_rooms,
                    COUNT(cs.reservation_id) AS reservation_count,
                    COALESCE(SUM(cs.nights_in_period), 0) AS room_nights_sold,
                    ROUND(COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0), 2) AS room_revenue,
                    ROUND(COALESCE(SUM(cs.extras_charges * (cs.nights_in_period / cs.total_stay_nights)), 0.0), 2) AS extras_revenue,
                    ROUND(
                        COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0)
                        + COALESCE(SUM(cs.extras_charges * (cs.nights_in_period / cs.total_stay_nights)), 0.0),
                        2
                    ) AS total_revenue,
                    ROUND(
                        CASE WHEN (ci.operational_rooms * p.num_days) > 0
                            THEN (COALESCE(SUM(cs.nights_in_period), 0) * 100.0) / (ci.operational_rooms * p.num_days)
                            ELSE 0.0
                        END,
                        2
                    ) AS occupancy_percentage,
                    ROUND(
                        CASE WHEN COALESCE(SUM(cs.nights_in_period), 0) > 0
                            THEN COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0) / SUM(cs.nights_in_period)
                            ELSE 0.0
                        END,
                        2
                    ) AS adr,
                    ROUND(
                        CASE WHEN (ci.operational_rooms * p.num_days) > 0
                            THEN COALESCE(SUM(cs.nights_in_period * cs.nightly_rate), 0.0) / (ci.operational_rooms * p.num_days)
                            ELSE 0.0
                        END,
                        2
                    ) AS revpar
                FROM category_inventory ci
                CROSS JOIN period p
                LEFT JOIN category_stays cs ON cs.room_type_id = ci.room_type_id
                GROUP BY ci.room_type_id, ci.code, ci.name, ci.base_rate, ci.total_rooms, ci.operational_rooms, p.num_days
                ORDER BY room_revenue DESC, ci.base_rate DESC
            SQL;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            ':start_date' => $start,
            ':end_date' => $end,
        ]);

        return array_map(static function (array $row): array {
            return [
                'room_type_id' => (int) $row['room_type_id'],
                'category_code' => (string) $row['category_code'],
                'category_name' => (string) $row['category_name'],
                'base_rate' => (float) $row['base_rate'],
                'total_rooms' => (int) $row['total_rooms'],
                'operational_rooms' => (int) $row['operational_rooms'],
                'reservation_count' => (int) $row['reservation_count'],
                'room_nights_sold' => (int) $row['room_nights_sold'],
                'room_revenue' => (float) $row['room_revenue'],
                'extras_revenue' => (float) $row['extras_revenue'],
                'total_revenue' => (float) $row['total_revenue'],
                'occupancy_percentage' => (float) $row['occupancy_percentage'],
                'adr' => (float) $row['adr'],
                'revpar' => (float) $row['revpar'],
            ];
        }, $stmt->fetchAll());
    }

    /**
     * Computes aggregate KPI summary across all room categories for the given period.
     */
    public function getSummary(string $startDate, string $endDate): array
    {
        [, , $numDays] = $this->validateDateRange($startDate, $endDate);
        $categories = $this->getCategoryWiseRevenue($startDate, $endDate);

        $totalRooms = 0;
        $operationalRooms = 0;
        $occupiedRoomNights = 0;
        $totalRoomRevenue = 0.0;
        $totalExtrasRevenue = 0.0;

        foreach ($categories as $cat) {
            $totalRooms += $cat['total_rooms'];
            $operationalRooms += $cat['operational_rooms'];
            $occupiedRoomNights += $cat['room_nights_sold'];
            $totalRoomRevenue += $cat['room_revenue'];
            $totalExtrasRevenue += $cat['extras_revenue'];
        }

        $availableRoomNights = $operationalRooms * $numDays;
        $occupancyPct = $availableRoomNights > 0
            ? round(($occupiedRoomNights * 100.0) / $availableRoomNights, 2)
            : 0.0;
        $adr = $occupiedRoomNights > 0
            ? round($totalRoomRevenue / $occupiedRoomNights, 2)
            : 0.0;
        $revpar = $availableRoomNights > 0
            ? round($totalRoomRevenue / $availableRoomNights, 2)
            : 0.0;

        return [
            'total_rooms' => $totalRooms,
            'operational_rooms' => $operationalRooms,
            'period_days' => $numDays,
            'available_room_nights' => $availableRoomNights,
            'occupied_room_nights' => $occupiedRoomNights,
            'occupancy_percentage' => $occupancyPct,
            'total_room_revenue' => round($totalRoomRevenue, 2),
            'total_extras_revenue' => round($totalExtrasRevenue, 2),
            'total_revenue' => round($totalRoomRevenue + $totalExtrasRevenue, 2),
            'adr' => $adr,
            'revpar' => $revpar,
        ];
    }
}
