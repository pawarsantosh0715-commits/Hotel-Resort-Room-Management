# Project 2: Hotel & Resort Room Management — College Logbook (Day 11–20)

**Project:** Aurelia Grand Resort & Spa — Hotel & Resort Room Management Portal  
**Stack:** React (CRA) Frontend + PHP 8 (PDO) REST API + MySQL / SQLite Relational Database  
**Live Local URLs:**
- **Frontend Production Build:** `http://localhost:8080/Hotel-Resort-Room-Management/build/`
- **Backend API Base:** `http://localhost:8080/Hotel-Resort-Room-Management/backend/public/api/`
- **Database:** `hotel_resort_db` (MySQL InnoDB via XAMPP) / `backend/storage/hotel.sqlite` (SQLite fallback)

---

## Day-by-Day Summary (Day 11–20)

| Day | Task | Key Deliverables & Files | Status |
|---|---|---|---|
| **Day 11** | Project 2 Setup, DB Schema & Date Picker Logic | Relational schema (`room_types`, `rooms`, `guests`, `reservations`, `room_bills`, `room_photos`, `users`) in `backend/database/schema_mysql.sql` & `schema_sqlite.sql`; seed data in `seed.sql`; portal setup and check-in/check-out date selection in `src/pages/home/Homepage.js` and `src/pages/booking/BookingPage.js`. | Complete |
| **Day 12** | Live Room Availability Search | Date-overlap availability SQL queries (`backend/database/availability_queries.sql`) and live room search API (`backend/public/api/rooms.php?check_in=...&check_out=...&guests=...`) connected to `src/pages/rooms/Roompage.js`. | Complete |
| **Day 13** | Room Detail & Meal Plan Selector | Room detail modal & meal plans (`EP`, `CP`, `MAP`, `AP`) with live tariff calculation via `backend/public/api/room-details.php`, `backend/src/Services/TariffCalculator.php`, and `src/components/RoomDetailModal.js`. | Complete |
| **Day 14** | Reservation Checkout & Confirmation | Guest contact/ID form connected to atomic reservation API (`backend/public/api/reservations.php`, `backend/src/Models/Reservation.php`) generating confirmation references and initial `room_bills`. | Complete |
| **Day 15** | Reception Front-Desk Check-In/Out UI | Receptionist dashboard (`src/pages/frontdesk/FrontDeskPage.js`) connected to `backend/public/api/reception.php` handling `confirmed → checked_in → checked_out` state transitions and live room occupancy status. | Complete |
| **Day 16** | Extra Services & Final Folio Billing | Extra service charge additions (`spa`, `dining`, `laundry`, `transfers`), partial/full payments, and A4 GST tax invoice folio via `backend/public/api/folio.php`, `backend/src/Models/RoomBill.php`, and `src/pages/folio/GuestFolioPage.js`. | Complete |
| **Day 17** | Housekeeping & Room Master Manager | Admin room master CRUD (add/edit/delete rooms, update nightly tariffs) and housekeeping status toggle (`Clean / Available` vs `Cleaning`) via `backend/public/api/housekeeping.php`, `rooms.php`, and `src/pages/admin/AdminManagerPage.js`. | Complete |
| **Day 18** | Occupancy & Revenue Dashboard UI | Manager analytics view in `src/pages/admin/AdminManagerPage.js` & `.css` connected to `backend/public/api/analytics.php` & `backend/src/Models/Analytics.php`: `7D`/`14D`/`30D`/`6M` presets, KPI cards (`Occupancy Rate`, `RevPAR`, `Period Revenue`, `ADR`), **Daily Occupancy %** bar chart, smooth SVG **Daily RevPAR Trend**, **Weekly/Monthly Revenue** breakdown with **Room vs. Extras split bar**, and **Revenue by Room Category** chart. Fixed MySQL `SQLSTATE[HY093]` parameter binding bug using a `bounds` CTE. | Complete |
| **Day 19** | Date-Overlap & Checkout Edge QA | Executed live QA against `POST /api/reservations.php`: verified check-out prior to check-in (`400`) and same-day check-out (`400`) are rejected. Caught and fixed a real MySQL InnoDB `REPEATABLE READ` concurrency race condition where 3 simultaneous requests returned `201, 201, 201` by adding `FOR UPDATE` locking read inside `Reservation::findConflicts()`. Re-verified 3 concurrent identical requests now return **`201, 409, 409`**. | Complete |
| **Day 20** | Project 2 Live Deployment & Verification | Rebuilt clean production React bundle (`npm run build`, 0 errors / 0 warnings, `build/static/js/main.15247afe.js`), removed committed merge conflict markers from `build/`, ran `backend/scripts/verify_live_apis.ps1` against live Apache + MySQL (**12/12 passed, 0 failed**), verified end-to-end booking → check-in → check-out → folio billing lifecycle, and updated this Day 11–20 logbook. | Complete |

---

## Verified Live QA Results (2027-01-01)

### Day 19 — Edge & Concurrency QA
- **Check-out prior to check-in (`2027-04-15 → 2027-04-12`):** `HTTP 400` — *"Check-out date must be after check-in date."*
- **Same-day check-out (`2027-04-15 → 2027-04-15`):** `HTTP 400` — *"Check-out date must be after check-in date."*
- **3 Concurrent identical bookings (`Room 301`, `2027-05-10 → 2027-05-12`):**
  - Before fix: `201, 201, 201` (race condition bug caught!)
  - After adding `FOR UPDATE` to `Reservation::findConflicts()`: **`409, 409, 201`** (1 winner created, 2 conflicts cleanly rejected with `Room 301 is already booked`).

### Day 20 — Live API Verification Suite (`backend/scripts/verify_live_apis.ps1`)
- `[PASS]` `GET rooms.php` returns 18 seeded rooms
- `[PASS]` `GET rooms.php?check_in=...&check_out=...&guests=2` filters available rooms
- `[PASS]` `GET room-details.php` calculates tariff & availability
- `[PASS]` `GET reservations.php` returns seeded reservations
- `[PASS]` `POST reservations.php` creates atomic booking + `room_bill`
- `[PASS]` `GET reservations.php?booking_reference=...` fetches created booking
- `[PASS]` `POST reservations.php` rejects overlapping dates with `HTTP 409`
- `[PASS]` `GET reception.php` returns live occupancy summary
- `[PASS]` `POST reception.php` executes `check_in` and `check_out` lifecycle
- `[PASS]` `GET/POST folio.php` retrieves invoice, adds charge, and records payment
- `[PASS]` `GET housekeeping.php` returns room status breakdown
- `[PASS]` `GET auth.php` returns seeded admin user from MySQL
- **Summary:** **12 passed, 0 failed** (test records automatically cleaned up).

### Production Build
- `npm run build` → **`Compiled successfully.`** (`main.15247afe.js`, `main.68f3a5b9.css`)
- `git grep -n "<<<<<<<"` → **No conflict markers found**
