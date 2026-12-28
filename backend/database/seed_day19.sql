-- Day 19: Query Optimization & Data Seeding (Idempotent SQLite Migration)
-- 1. Index reservation date columns for fast date-overlap & daily occupancy/revenue aggregation
CREATE INDEX IF NOT EXISTS idx_reservations_dates ON reservations(check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_reservations_check_out ON reservations(check_out_date);
CREATE INDEX IF NOT EXISTS idx_reservations_status_dates ON reservations(status, check_in_date, check_out_date);

-- 2. Ensure Executive Suite room category exists alongside Standard and Deluxe
INSERT OR IGNORE INTO room_types (code, name, description, base_rate, max_occupancy, amenities)
VALUES (
    'EXC-STE',
    'Executive Suite',
    'Refined executive suite featuring a private lounge, dedicated workspace, and panoramic resort views.',
    360.00,
    3,
    '["Wi-Fi", "Executive Lounge Access", "King Bed", "Separate Living Area", "Workspace", "Espresso Machine"]'
);

-- 3. Populate sample rooms across Standard, Deluxe, and Executive Suite categories
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '104', id, 1, 'available', 'Standard Garden - East wing' FROM room_types WHERE code = 'STD-GDN';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '105', id, 1, 'occupied', 'Standard Garden - Quiet corner' FROM room_types WHERE code = 'STD-GDN';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '106', id, 1, 'available', 'Standard Garden - Poolside path' FROM room_types WHERE code = 'STD-GDN';

INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '203', id, 2, 'occupied', 'Deluxe Ocean View - Sunset facing' FROM room_types WHERE code = 'DLX-OCN';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '204', id, 2, 'available', 'Deluxe Ocean View - King suite' FROM room_types WHERE code = 'DLX-OCN';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '205', id, 2, 'occupied', 'Deluxe Ocean View - Upper terrace' FROM room_types WHERE code = 'DLX-OCN';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '206', id, 2, 'available', 'Deluxe Ocean View - Connecting door' FROM room_types WHERE code = 'DLX-OCN';

INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '302', id, 3, 'occupied', 'Executive Suite - VIP corner' FROM room_types WHERE code = 'EXC-STE';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '303', id, 3, 'available', 'Executive Suite - Lounge proximity' FROM room_types WHERE code = 'EXC-STE';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '304', id, 3, 'occupied', 'Executive Suite - Business traveler' FROM room_types WHERE code = 'EXC-STE';
INSERT OR IGNORE INTO rooms (room_number, room_type_id, floor, status, notes)
SELECT '305', id, 3, 'available', 'Executive Suite - Panoramic terrace' FROM room_types WHERE code = 'EXC-STE';

-- 4. Seed additional sample guests and reservations across Standard, Deluxe, and Executive Suite
INSERT OR IGNORE INTO guests (first_name, last_name, email, phone, id_type, id_number, address, vip_status) VALUES
('Liam', 'OConnor', 'liam.oconnor@example.com', '+353-87-555-0148', 'passport', 'IE903412', 'Dublin, Ireland', 1),
('Sophia', 'Chen', 'sophia.chen@example.com', '+65-9123-4567', 'passport', 'SG778231', 'Singapore', 1);

INSERT OR IGNORE INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
SELECT 'RES-2026-1005', g.id, r.id, '2026-12-20', '2026-12-25', 2, 'checked_out', 'Executive lounge breakfast'
FROM guests g, rooms r WHERE g.email = 'liam.oconnor@example.com' AND r.room_number = '302';

INSERT OR IGNORE INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
SELECT 'RES-2026-1006', g.id, r.id, '2026-12-24', '2026-12-29', 2, 'checked_in', 'Dedicated workspace setup'
FROM guests g, rooms r WHERE g.email = 'sophia.chen@example.com' AND r.room_number = '304';

INSERT OR IGNORE INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
SELECT 'RES-2026-1007', g.id, r.id, '2026-12-25', '2026-12-29', 2, 'checked_in', 'Ocean view sunset wing'
FROM guests g, rooms r WHERE g.email = 'aarav.sharma@example.com' AND r.room_number = '203';

INSERT OR IGNORE INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
SELECT 'RES-2026-1008', g.id, r.id, '2026-12-24', '2026-12-28', 2, 'checked_in', 'Quiet corner room'
FROM guests g, rooms r WHERE g.email = 'marcus.vance@example.com' AND r.room_number = '105';

INSERT OR IGNORE INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests)
SELECT 'RES-2026-1009', g.id, r.id, '2026-12-26', '2026-12-30', 3, 'confirmed', 'Extra rollaway bed'
FROM guests g, rooms r WHERE g.email = 'priya.nair@example.com' AND r.room_number = '205';

-- 5. Corresponding room bills for new reservations
INSERT OR IGNORE INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method, paid_at, notes)
SELECT res.id, 'BILL-2026-5005', 1800.00, 120.00, 230.40, 0.00, 2150.40, 2150.40, 'paid', 'card', '2026-12-25 10:30:00', '5 nights Executive Suite + Lounge'
FROM reservations res WHERE res.booking_reference = 'RES-2026-1005';

INSERT OR IGNORE INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method, paid_at, notes)
SELECT res.id, 'BILL-2026-5006', 1800.00, 95.00, 227.40, 0.00, 2122.40, 1000.00, 'partial', 'online', NULL, '5 nights Executive Suite + Room Service'
FROM reservations res WHERE res.booking_reference = 'RES-2026-1006';

INSERT OR IGNORE INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method, paid_at, notes)
SELECT res.id, 'BILL-2026-5007', 960.00, 60.00, 122.40, 0.00, 1142.40, 1142.40, 'paid', 'card', '2026-12-25 15:00:00', '4 nights Deluxe Ocean View'
FROM reservations res WHERE res.booking_reference = 'RES-2026-1007';

INSERT OR IGNORE INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method, paid_at, notes)
SELECT res.id, 'BILL-2026-5008', 560.00, 30.00, 70.80, 0.00, 660.80, 660.80, 'paid', 'card', '2026-12-24 14:00:00', '4 nights Standard Garden Room'
FROM reservations res WHERE res.booking_reference = 'RES-2026-1008';

INSERT OR IGNORE INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method, paid_at, notes)
SELECT res.id, 'BILL-2026-5009', 960.00, 0.00, 115.20, 0.00, 1075.20, 0.00, 'unpaid', NULL, NULL, '4 nights Deluxe Ocean View'
FROM reservations res WHERE res.booking_reference = 'RES-2026-1009';
