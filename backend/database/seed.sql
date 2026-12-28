-- Sample seed data for Hotel & Resort Room Management

INSERT INTO room_types (code, name, description, base_rate, max_occupancy, amenities) VALUES
('STD-GDN', 'Standard Garden Room', 'Cozy room overlooking the tropical resort gardens with a private balcony.', 140.00, 2, '["Wi-Fi", "Air Conditioning", "Garden Balcony", "Mini Bar"]'),
('DLX-OCN', 'Deluxe Ocean View', 'Spacious room with panoramic ocean views, king bed, and rain shower.', 240.00, 3, '["Wi-Fi", "Ocean View", "King Bed", "Rain Shower", "Espresso Machine"]'),
('STE-BCH', 'Beachfront Suite', 'Direct beach access suite with separate living area and soaking tub.', 420.00, 4, '["Wi-Fi", "Beach Access", "Living Room", "Soaking Tub", "Butler Service"]'),
('VLA-CLF', 'Presidential Cliff Villa', 'Private infinity pool villa perched on the resort cliffside.', 850.00, 6, '["Wi-Fi", "Private Pool", "2 Bedrooms", "Private Chef Option", "Ocean Panorama"]'),
('EXC-STE', 'Executive Suite', 'Refined executive suite featuring a private lounge, dedicated workspace, and panoramic resort views.', 360.00, 3, '["Wi-Fi", "Executive Lounge Access", "King Bed", "Separate Living Area", "Workspace", "Espresso Machine"]');

INSERT INTO rooms (room_number, room_type_id, floor, status, notes) VALUES
('101', 1, 1, 'available', 'Near lobby courtyard'),
('102', 1, 1, 'occupied', 'Guest prefers extra pillows'),
('103', 1, 1, 'maintenance', 'AC filter replacement scheduled'),
('104', 1, 1, 'available', 'Standard Garden - East wing'),
('105', 1, 1, 'occupied', 'Standard Garden - Quiet corner'),
('106', 1, 1, 'available', 'Standard Garden - Poolside path'),
('201', 2, 2, 'available', 'Corner ocean view'),
('202', 2, 2, 'cleaning', 'Checkout completed at 10:30'),
('203', 2, 2, 'occupied', 'Deluxe Ocean View - Sunset facing'),
('204', 2, 2, 'available', 'Deluxe Ocean View - King suite'),
('205', 2, 2, 'occupied', 'Deluxe Ocean View - Upper terrace'),
('206', 2, 2, 'available', 'Deluxe Ocean View - Connecting door'),
('301', 3, 3, 'occupied', 'Honeymoon setup'),
('302', 5, 3, 'occupied', 'Executive Suite - VIP corner'),
('303', 5, 3, 'available', 'Executive Suite - Lounge proximity'),
('304', 5, 3, 'occupied', 'Executive Suite - Business traveler'),
('305', 5, 3, 'available', 'Executive Suite - Panoramic terrace'),
('401', 4, 4, 'available', 'Pool heated to 29C');

INSERT INTO guests (first_name, last_name, email, phone, id_type, id_number, address, vip_status) VALUES
('Aarav', 'Sharma', 'aarav.sharma@example.com', '+91-98201-44120', 'passport', 'P8821045', 'Mumbai, India', 1),
('Elena', 'Rostova', 'elena.rostova@example.com', '+44-7700-900412', 'passport', 'UK4419201', 'London, UK', 1),
('Marcus', 'Vance', 'marcus.vance@example.com', '+1-415-555-0193', 'drivers_license', 'CA-D991023', 'San Francisco, USA', 0),
('Priya', 'Nair', 'priya.nair@example.com', '+91-98450-11822', 'national_id', 'IND-7712-9044', 'Bengaluru, India', 0),
('Liam', 'OConnor', 'liam.oconnor@example.com', '+353-87-555-0148', 'passport', 'IE903412', 'Dublin, Ireland', 1),
('Sophia', 'Chen', 'sophia.chen@example.com', '+65-9123-4567', 'passport', 'SG778231', 'Singapore', 1);

INSERT INTO reservations (booking_reference, guest_id, room_id, check_in_date, check_out_date, num_guests, status, special_requests) VALUES
('RES-2026-1001', 1, 2, '2026-12-21', '2026-12-25', 2, 'checked_in', 'Extra pillows and late checkout'),
('RES-2026-1002', 2, 13, '2026-12-22', '2026-12-27', 2, 'checked_in', 'Honeymoon fruit basket'),
('RES-2026-1003', 3, 7, '2026-12-26', '2026-12-30', 2, 'confirmed', 'High floor preferred'),
('RES-2026-1004', 4, 1, '2026-12-18', '2026-12-20', 1, 'checked_out', 'Airport shuttle'),
('RES-2026-1005', 5, 14, '2026-12-20', '2026-12-25', 2, 'checked_out', 'Executive lounge breakfast'),
('RES-2026-1006', 6, 16, '2026-12-24', '2026-12-29', 2, 'checked_in', 'Dedicated workspace setup'),
('RES-2026-1007', 1, 9, '2026-12-25', '2026-12-29', 2, 'checked_in', 'Ocean view sunset wing'),
('RES-2026-1008', 3, 5, '2026-12-24', '2026-12-28', 2, 'checked_in', 'Quiet corner room'),
('RES-2026-1009', 4, 11, '2026-12-26', '2026-12-30', 3, 'confirmed', 'Extra rollaway bed');

INSERT INTO room_bills (reservation_id, bill_number, room_charges, extras_charges, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_method, paid_at, notes) VALUES
(1, 'BILL-2026-5001', 560.00, 85.00, 77.40, 0.00, 722.40, 300.00, 'partial', 'card', NULL, '4 nights Standard Garden + Spa'),
(2, 'BILL-2026-5002', 2100.00, 240.00, 280.80, 150.00, 2470.80, 2470.80, 'paid', 'online', '2026-12-22 14:15:00', '5 nights Beachfront Suite + VIP discount'),
(3, 'BILL-2026-5003', 960.00, 0.00, 115.20, 0.00, 1075.20, 0.00, 'unpaid', NULL, NULL, '4 nights Deluxe Ocean View'),
(4, 'BILL-2026-5004', 280.00, 45.00, 39.00, 0.00, 364.00, 364.00, 'paid', 'cash', '2026-12-20 11:00:00', '2 nights Standard Garden + Shuttle'),
(5, 'BILL-2026-5005', 1800.00, 120.00, 230.40, 0.00, 2150.40, 2150.40, 'paid', 'card', '2026-12-25 10:30:00', '5 nights Executive Suite + Lounge'),
(6, 'BILL-2026-5006', 1800.00, 95.00, 227.40, 0.00, 2122.40, 1000.00, 'partial', 'online', NULL, '5 nights Executive Suite + Room Service'),
(7, 'BILL-2026-5007', 960.00, 60.00, 122.40, 0.00, 1142.40, 1142.40, 'paid', 'card', '2026-12-25 15:00:00', '4 nights Deluxe Ocean View'),
(8, 'BILL-2026-5008', 560.00, 30.00, 70.80, 0.00, 660.80, 660.80, 'paid', 'card', '2026-12-24 14:00:00', '4 nights Standard Garden Room'),
(9, 'BILL-2026-5009', 960.00, 0.00, 115.20, 0.00, 1075.20, 0.00, 'unpaid', NULL, NULL, '4 nights Deluxe Ocean View');

INSERT INTO room_photos (room_type_id, url, caption, sort_order, is_primary) VALUES
(1, '/assets/rooms/std-garden-1.jpg', 'Standard Garden Room with private balcony', 1, 1),
(1, '/assets/rooms/std-garden-2.jpg', 'Tropical garden courtyard view', 2, 0),
(2, '/assets/rooms/dlx-ocean-1.jpg', 'Deluxe Ocean View king bedroom', 1, 1),
(2, '/assets/rooms/dlx-ocean-2.jpg', 'Panoramic oceanfront terrace', 2, 0),
(3, '/assets/rooms/ste-beach-1.jpg', 'Beachfront Suite living area', 1, 1),
(3, '/assets/rooms/ste-beach-2.jpg', 'Deep soaking tub & rain shower', 2, 0),
(4, '/assets/rooms/vla-cliff-1.jpg', 'Presidential Cliff Villa infinity pool', 1, 1),
(4, '/assets/rooms/vla-cliff-2.jpg', 'Private sunset dining deck', 2, 0);
