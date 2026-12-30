# College Project Logbook — Days 11 to 20

**Project Title:** Hotel & Resort Room Management System (Aurelia Grand Resort)  
**Tech Stack:** React (Frontend), PHP 8.2 PDO (Backend REST APIs), MySQL / MariaDB (Production DB) & SQLite (Fallback), XAMPP (Apache + MariaDB)  
**Repository:** `Hotel-Resort-Room-Management`

---

## Day 11 — Hotel Relational Database Schema & Seed Setup
- **Objective:** Design and implement the core relational database schema for hotel operations with full referential integrity.
- **Work Done:**
  - Created normalized schemas in `backend/database/schema_mysql.sql` (InnoDB, `utf8mb4`) and `backend/database/schema_sqlite.sql` with foreign keys, check constraints, and indexes.
  - Defined core tables: `room_types`, `rooms`, `guests`, `reservations`, `room_bills`, and `room_photos`.
  - Built `backend/src/Database.php` as a singleton PDO connection manager supporting both SQLite and MySQL, plus initial seed data in `backend/database/seed.sql` and a PHP dashboard in `backend/public/index.php`.
- **Outcome:** Relational schema and seed data verified with foreign-key cascading and status constraints.

## Day 12 — Room Availability & Date-Overlap Queries
- **Objective:** Implement accurate room availability filtering for `[check_in, check_out)` date ranges without double-booking.
- **Work Done:**
  - Authored SQL availability and conflict-detection queries in `backend/database/availability_queries.sql`.
  - Implemented `Room::findAvailable()` and `Room::isAvailable()` in `backend/src/Models/Room.php` using `NOT EXISTS` half-open interval overlap logic (`check_in_date < :check_out AND check_out_date > :check_in`).
  - Exposed availability filtering via `GET /backend/public/api/rooms.php?check_in=...&check_out=...&guests=...`.
- **Outcome:** Room search accurately excludes maintenance rooms and rooms with overlapping active reservations (`pending`, `confirmed`, `checked_in`).

## Day 13 — Room Details API & Dynamic Tariff Calculator
- **Objective:** Build per-room detail retrieval with meal-plan tariff calculation and GST breakdown.
- **Work Done:**
  - Implemented `App\Services\TariffCalculator` (`backend/src/Services/TariffCalculator.php`) to compute nightly rates, meal-plan supplements (`EP`, `CP`, `MAP`, `AP`), and applicable GST slabs.
  - Built `GET /backend/public/api/room-details.php` combining `Room::findDetails()`, `Room::isAvailable()`, and `TariffCalculator::calculate()`.
  - Integrated room detail inspection and gallery views in `src/components/RoomDetailModal.js` and `src/pages/rooms/Roompage.js`.
- **Outcome:** Room detail modal and API return live availability, amenities, photos, and itemized tariff quotes.

## Day 14 — Atomic Reservation Booking API & Double-Booking Prevention
- **Objective:** Guarantee concurrency-safe booking creation with automatic guest lookup and bill generation.
- **Work Done:**
  - Implemented `Reservation::createAtomic()` in `backend/src/Models/Reservation.php` using `BEGIN IMMEDIATE` (SQLite) and `beginTransaction()` + `SELECT ... FOR UPDATE` (MySQL).
  - Built `backend/public/api/reservations.php` (`GET` list/lookup by `booking_reference`, `POST` atomic booking) returning HTTP `201 Created` on success and HTTP `409 Conflict` on overlapping dates.
  - Connected `src/pages/booking/BookingPage.js` and `src/services/api.js` to the live reservation endpoint.
- **Outcome:** Concurrent or overlapping booking attempts are rejected cleanly with `409 Conflict`, while valid bookings atomically create both `reservations` and `room_bills` records.

## Day 15 — Front Desk Check-In / Check-Out & Live Occupancy
- **Objective:** Enable reception staff to manage arrivals, in-house stays, departures, and real-time room occupancy.
- **Work Done:**
  - Implemented `Reservation::transitionStatus()` and `Reservation::getLiveOccupancySummary()` in `backend/src/Models/Reservation.php`.
  - Created `backend/public/api/reception.php` (`GET` arrivals/in-house/occupancy summary; `POST`/`PATCH` for `confirm`, `check_in`, `check_out`, `cancel`, `mark_room_available`).
  - Synchronized room status transitions (`checked_in` → `occupied`, `checked_out` → `cleaning`) and wired `src/pages/frontdesk/FrontDeskPage.js`.
- **Outcome:** Front desk operations update reservation and room states atomically and reflect live occupancy metrics.

## Day 16 — Guest Folio & Itemized GST Billing System
- **Objective:** Support itemized extra charges, automatic GST recalculation, and payment recording per reservation.
- **Work Done:**
  - Added the `folio_charges` table (`room_service`, `laundry`, `spa`, `minibar`, `transport`, `other`) and `RoomBill::getFolioInvoice()`, `addCharge()`, `deleteCharge()`, `recalculateBill()`, and `recordPayment()` in `backend/src/Models/RoomBill.php`.
  - Built `backend/public/api/folio.php` (`GET`, `POST`, `DELETE`) and connected `src/pages/folio/GuestFolioPage.js`.
- **Outcome:** Staff and guests can view itemized folios with CGST/SGST breakdown, post/remove extra charges, and record partial or full payments.

## Day 17 — Housekeeping & Room Status Management
- **Objective:** Track rooms needing cleaning or maintenance and allow quick status turnaround.
- **Work Done:**
  - Implemented `Room::toggleHousekeeping()` and `Room::getStatusSummary()` in `backend/src/Models/Room.php`.
  - Created `backend/public/api/housekeeping.php` (`GET` status breakdown of `cleaning` and `maintenance` rooms; `POST`/`PATCH` to toggle room status back to `available`).
- **Outcome:** Housekeeping workflow cleanly transitions post-checkout `cleaning` rooms back to `available` for new bookings.

## Day 18 — Authentication & Admin Room/Tariff Management
- **Objective:** Add user authentication (`guest`/`admin` roles) and full admin CRUD for rooms and custom tariffs.
- **Work Done:**
  - Added `users` table and built `backend/public/api/auth.php` with `password_hash()`/`password_verify()`, default admin seeding (`admin@aureliagrand.com`), and login/registration endpoints.
  - Extended `backend/public/api/rooms.php` (`POST`, `PATCH`/`PUT`, `DELETE`) to support room creation, tariff updates (`update_tariff`), and status management.
  - Connected `src/pages/auth/AuthPage.js`, `src/pages/profile/ProfilePage.js`, and `src/pages/admin/AdminManagerPage.js`.
- **Outcome:** Role-based login and admin room/tariff management operate end-to-end against the backend database.

## Day 19 — Query Optimization & Comprehensive Data Seeding
- **Objective:** Optimize date-range reservation queries with composite indexes and expand seed data across room categories.
- **Work Done:**
  - Added composite date-range indexes (`idx_reservations_dates`, `idx_reservations_check_out`, `idx_reservations_status_dates`) in `schema_mysql.sql`, `schema_sqlite.sql`, `seed_day19.sql`, and `Database::ensureSqliteIndexes()`.
  - Seeded the `EXC-STE` (Executive Suite) category and expanded the inventory to 18 rooms (`101`–`401`), 6 guests, 9 reservations, and 9 room bills across all statuses.
- **Outcome:** Faster date-overlap and occupancy queries with realistic multi-category resort data.

## Day 20 — Live Server DB Deployment, Backup Setup & API Verification
- **Objective:** Deploy the production MySQL database, configure automated backups, and verify all reservation APIs live.
- **Work Done:**
  - Updated `backend/database/schema_mysql.sql` with `users` and `folio_charges` tables for full parity with SQLite.
  - Added `backend/.env` / `backend/.env.example` environment loading to `backend/src/Database.php` so XAMPP Apache connects directly to MySQL (`hotel_resort_db`).
  - Fixed MySQL native prepared-statement compatibility (`PDO::ATTR_EMULATE_PREPARES => false`) in `RoomBill.php`, `auth.php`, `Room::isAvailable()`, and `Reservation::findConflicts()`.
  - Deployed `hotel_resort_db` to live MariaDB (`10.4.32`) with all 8 tables and seed records.
  - Created `backend/scripts/backup_db.ps1` (timestamped `mysqldump --single-transaction` + SQLite snapshot + table verification + 14-backup retention pruning) and `backend/scripts/restore_db.ps1`.
  - Created and executed `backend/scripts/verify_live_apis.ps1` against `http://localhost:8080/Hotel-Resort-Room-Management/backend/public/api` — all **12/12** live API checks passed (rooms, availability search, room details + tariff, reservations list/create/lookup, 409 double-booking conflict, reception check-in/check-out, folio charge + payment, housekeeping, and auth).
- **Outcome:** Production MySQL database is live, automated backups are verified (`backend/backups/hotel_resort_db_*.sql`), and all reservation APIs are verified end-to-end.

