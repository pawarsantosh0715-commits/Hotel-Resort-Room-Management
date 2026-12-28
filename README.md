# Hotel & Resort Room Management (PHP)

Implementation of **Project 2 — Day 11: Hotel Relational DB Schema** in PHP (PDO) with both **SQLite** (zero-config default) and **MySQL 8+** support.

## Relational Database Schema

Core tables in [`backend/database/schema_sqlite.sql`](backend/database/schema_sqlite.sql) and [`backend/database/schema_mysql.sql`](backend/database/schema_mysql.sql):

```mermaid
erDiagram
    room_types ||--o{ rooms : "has"
    guests ||--o{ reservations : "books"
    rooms ||--o{ reservations : "assigned to"
    reservations ||--|| room_bills : "generates"

    room_types {
        int id PK
        string code UK
        string name
        decimal base_rate
        int max_occupancy
        text amenities
    }
    rooms {
        int id PK
        string room_number UK
        int room_type_id FK
        int floor
        string status
    }
    guests {
        int id PK
        string first_name
        string last_name
        string email UK
        string phone
        string id_type
        string id_number
        bool vip_status
    }
    reservations {
        int id PK
        string booking_reference UK
        int guest_id FK
        int room_id FK
        date check_in_date
        date check_out_date
        int num_guests
        string status
    }
    room_bills {
        int id PK
        int reservation_id FK
        string bill_number UK
        decimal room_charges
        decimal extras_charges
        decimal tax_amount
        decimal discount_amount
        decimal total_amount
        decimal paid_amount
        string payment_status
        string payment_method
    }
```

## Project Structure

- `backend/database/schema_sqlite.sql` — SQLite DDL with foreign keys, check constraints, and indexes
- `backend/database/schema_mysql.sql` — MySQL 8+ DDL (`InnoDB`, `utf8mb4`)
- `backend/database/seed.sql` — Initial sample resort data
- `backend/src/Database.php` — PDO connection manager (auto-initializes `backend/storage/hotel.sqlite` on first run)
- `backend/src/Models/` — `RoomType`, `Room`, `Guest`, `Reservation`, `RoomBill`
- `backend/public/index.php` & `backend/public/style.css` — PHP web dashboard for managing all 5 entities
- `src/` & `public/` — React frontend application (`npm start` / `npm run build` from root)

## Running Locally

### Option 1: SQLite (Default, zero-config)
Requires PHP 8.1+ with `pdo_sqlite`:

```bash
php -S localhost:8000 -t backend/public
```

Then open `http://localhost:8000`. On the first request, `backend/storage/hotel.sqlite` is automatically created and seeded.

### Option 2: MySQL
1. Import the schema and seed data:
   ```bash
   mysql -u root -p < backend/database/schema_mysql.sql
   mysql -u root -p hotel_resort_db < backend/database/seed.sql
   ```
2. Set environment variables and start PHP:
   ```bash
   set DB_DRIVER=mysql
   set DB_HOST=127.0.0.1
   set DB_NAME=hotel_resort_db
   set DB_USER=root
   set DB_PASS=your_password
   php -S localhost:8000 -t backend/public
   ```
