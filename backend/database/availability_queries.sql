-- Day 12: Date-Overlap Availability Queries
--
-- Interval convention: [check_in_date, check_out_date) (half-open)
--   * A guest checks in on check_in_date and checks out on check_out_date.
--   * Same-day turnover is ALLOWED: if Reservation A ends on 2026-12-25 and
--     Reservation B starts on 2026-12-25, they do NOT overlap.
--   * Two intervals [A_start, A_end) and [B_start, B_end) overlap if and only if:
--       A_start < B_end AND A_end > B_start
--   * Only active reservations block a room:
--       status IN ('pending', 'confirmed', 'checked_in')
--     (equivalently: status NOT IN ('cancelled', 'checked_out'))

-- ---------------------------------------------------------------------------
-- 1. Find all available rooms for a requested date range
--    Parameters: :check_in, :check_out, :min_guests, :room_type_id (optional)
-- ---------------------------------------------------------------------------
SELECT
    r.id,
    r.room_number,
    r.floor,
    r.status AS current_room_status,
    rt.id AS room_type_id,
    rt.code AS room_type_code,
    rt.name AS room_type_name,
    rt.base_rate,
    rt.max_occupancy
FROM rooms r
INNER JOIN room_types rt ON rt.id = r.room_type_id
WHERE r.status != 'maintenance'
  AND rt.max_occupancy >= :min_guests
  AND (:room_type_id IS NULL OR r.room_type_id = :room_type_id)
  AND NOT EXISTS (
      SELECT 1
      FROM reservations res
      WHERE res.room_id = r.id
        AND res.status IN ('pending', 'confirmed', 'checked_in')
        AND res.check_in_date < :check_out
        AND res.check_out_date > :check_in
  )
ORDER BY rt.base_rate ASC, r.floor ASC, r.room_number ASC;

-- ---------------------------------------------------------------------------
-- 2. Check whether a specific room is available for a date range
--    (supports excluding an existing reservation when rescheduling)
--    Parameters: :room_id, :check_in, :check_out, :exclude_reservation_id
-- ---------------------------------------------------------------------------
SELECT
    CASE
        WHEN r.status = 'maintenance' THEN 0
        WHEN EXISTS (
            SELECT 1
            FROM reservations res
            WHERE res.room_id = r.id
              AND res.status IN ('pending', 'confirmed', 'checked_in')
              AND (:exclude_reservation_id IS NULL OR res.id != :exclude_reservation_id)
              AND res.check_in_date < :check_out
              AND res.check_out_date > :check_in
        ) THEN 0
        ELSE 1
    END AS is_available
FROM rooms r
WHERE r.id = :room_id;

-- ---------------------------------------------------------------------------
-- 3. List conflicting reservations for a room & date range
--    Parameters: :room_id, :check_in, :check_out, :exclude_reservation_id
-- ---------------------------------------------------------------------------
SELECT
    res.id,
    res.booking_reference,
    res.check_in_date,
    res.check_out_date,
    res.status,
    g.first_name,
    g.last_name
FROM reservations res
INNER JOIN guests g ON g.id = res.guest_id
WHERE res.room_id = :room_id
  AND res.status IN ('pending', 'confirmed', 'checked_in')
  AND (:exclude_reservation_id IS NULL OR res.id != :exclude_reservation_id)
  AND res.check_in_date < :check_out
  AND res.check_out_date > :check_in
ORDER BY res.check_in_date ASC;
