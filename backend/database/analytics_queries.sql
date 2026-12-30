-- Day 18: Occupancy Rate & Revenue Aggregation Queries (SQLite)
--
-- Conventions:
--   * Half-open stay interval [check_in_date, check_out_date): a guest occupies
--     a room on calendar day D iff check_in_date <= D AND check_out_date > D.
--   * Revenue-generating / occupied statuses: ('confirmed', 'checked_in', 'checked_out').
--   * Operational room inventory excludes rooms in 'maintenance'.
--   * Nightly room rate uses room_bills.room_charges / total_nights when billed,
--     falling back to room_types.base_rate.

-- ---------------------------------------------------------------------------
-- 1. Daily Occupancy Percentage, ADR, and RevPAR
--    Parameters: :start_date (YYYY-MM-DD), :end_date (YYYY-MM-DD)
-- ---------------------------------------------------------------------------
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
ORDER BY ds.day ASC;

-- ---------------------------------------------------------------------------
-- 2. Category-Wise Room Revenue, Occupancy %, ADR, and RevPAR
--    Parameters: :start_date (YYYY-MM-DD), :end_date (YYYY-MM-DD)
-- ---------------------------------------------------------------------------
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
ORDER BY room_revenue DESC, ci.base_rate DESC;
