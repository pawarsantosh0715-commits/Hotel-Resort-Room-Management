-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: hotel_resort_db
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `hotel_resort_db`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `hotel_resort_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `hotel_resort_db`;

--
-- Table structure for table `folio_charges`
--

DROP TABLE IF EXISTS `folio_charges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `folio_charges` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `reservation_id` bigint(20) unsigned NOT NULL,
  `category` enum('room_service','laundry','spa','minibar','transport','other') NOT NULL DEFAULT 'room_service',
  `description` varchar(200) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `quantity` int(10) unsigned NOT NULL DEFAULT 1,
  `line_total` decimal(10,2) NOT NULL,
  `charged_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_folio_charges_res` (`reservation_id`),
  CONSTRAINT `fk_folio_charges_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_folio_charges_amount` CHECK (`amount` > 0),
  CONSTRAINT `chk_folio_charges_qty` CHECK (`quantity` > 0),
  CONSTRAINT `chk_folio_charges_total` CHECK (`line_total` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `folio_charges`
--

LOCK TABLES `folio_charges` WRITE;
/*!40000 ALTER TABLE `folio_charges` DISABLE KEYS */;
INSERT INTO `folio_charges` VALUES (5,1,'spa','Aurelia Holistic Spa Session',2500.00,1,2500.00,'2026-12-30 07:49:13'),(6,2,'room_service','Beachfront Private Dining',6500.00,1,6500.00,'2026-12-30 07:49:13'),(7,5,'room_service','Executive Lounge Dining',4500.00,1,4500.00,'2026-12-30 07:49:13');
/*!40000 ALTER TABLE `folio_charges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `guests`
--

DROP TABLE IF EXISTS `guests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `guests` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `id_type` enum('passport','national_id','drivers_license') NOT NULL DEFAULT 'passport',
  `id_number` varchar(80) NOT NULL,
  `address` text DEFAULT NULL,
  `vip_status` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `guests`
--

LOCK TABLES `guests` WRITE;
/*!40000 ALTER TABLE `guests` DISABLE KEYS */;
INSERT INTO `guests` VALUES (1,'Aarav','Sharma','aarav.sharma@example.com','+91-98201-44120','passport','P8821045','Mumbai, India',1,'2026-12-30 06:52:37','2026-12-30 06:52:37'),(2,'Elena','Rostova','elena.rostova@example.com','+44-7700-900412','passport','UK4419201','London, UK',1,'2026-12-30 06:52:37','2026-12-30 06:52:37'),(3,'Marcus','Vance','marcus.vance@example.com','+1-415-555-0193','drivers_license','CA-D991023','San Francisco, USA',0,'2026-12-30 06:52:37','2026-12-30 06:52:37'),(4,'Priya','Nair','priya.nair@example.com','+91-98450-11822','national_id','IND-7712-9044','Bengaluru, India',0,'2026-12-30 06:52:37','2026-12-30 06:52:37'),(5,'Liam','OConnor','liam.oconnor@example.com','+353-87-555-0148','passport','IE903412','Dublin, Ireland',1,'2026-12-30 06:52:37','2026-12-30 06:52:37'),(6,'Sophia','Chen','sophia.chen@example.com','+65-9123-4567','passport','SG778231','Singapore',1,'2026-12-30 06:52:37','2026-12-30 06:52:37'),(8,'Test','-','t@example.com','0000000000','passport','PENDING',NULL,0,'2026-12-30 06:53:56','2026-12-30 06:53:56'),(12,'j','-','jash.narola567@gmail.com','+917861908799','passport','Aadhaar / Passport',NULL,0,'2026-12-30 07:47:55','2026-12-30 07:47:55');
/*!40000 ALTER TABLE `guests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reservations`
--

DROP TABLE IF EXISTS `reservations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reservations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `booking_reference` varchar(30) NOT NULL,
  `guest_id` bigint(20) unsigned NOT NULL,
  `room_id` bigint(20) unsigned NOT NULL,
  `check_in_date` date NOT NULL,
  `check_out_date` date NOT NULL,
  `num_guests` int(10) unsigned NOT NULL DEFAULT 1,
  `status` enum('pending','confirmed','checked_in','checked_out','cancelled') NOT NULL DEFAULT 'confirmed',
  `special_requests` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_reference` (`booking_reference`),
  KEY `idx_reservations_guest` (`guest_id`),
  KEY `idx_reservations_room_dates` (`room_id`,`check_in_date`,`check_out_date`),
  KEY `idx_reservations_dates` (`check_in_date`,`check_out_date`),
  KEY `idx_reservations_check_out` (`check_out_date`),
  KEY `idx_reservations_status_dates` (`status`,`check_in_date`,`check_out_date`),
  KEY `idx_reservations_status` (`status`),
  CONSTRAINT `fk_reservations_guest` FOREIGN KEY (`guest_id`) REFERENCES `guests` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_reservations_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_reservations_dates` CHECK (`check_out_date` > `check_in_date`),
  CONSTRAINT `chk_reservations_guests` CHECK (`num_guests` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservations`
--

LOCK TABLES `reservations` WRITE;
/*!40000 ALTER TABLE `reservations` DISABLE KEYS */;
INSERT INTO `reservations` VALUES (1,'RES-2026-1001',1,2,'2026-12-21','2026-12-25',2,'checked_in','Extra pillows and late checkout','2026-12-30 06:52:37','2026-12-30 06:52:37'),(2,'RES-2026-1002',2,13,'2026-12-22','2026-12-27',2,'checked_in','Honeymoon fruit basket','2026-12-30 06:52:37','2026-12-30 06:52:37'),(3,'RES-2026-1003',3,7,'2026-12-26','2026-12-30',2,'confirmed','High floor preferred','2026-12-30 06:52:37','2026-12-30 06:52:37'),(4,'RES-2026-1004',4,1,'2026-12-18','2026-12-20',1,'checked_out','Airport shuttle','2026-12-30 06:52:37','2026-12-30 06:52:37'),(5,'RES-2026-1005',5,14,'2026-12-20','2026-12-25',2,'checked_out','Executive lounge breakfast','2026-12-30 06:52:37','2026-12-30 06:52:37'),(6,'RES-2026-1006',6,16,'2026-12-24','2026-12-29',2,'checked_in','Dedicated workspace setup','2026-12-30 06:52:37','2026-12-30 06:52:37'),(7,'RES-2026-1007',1,9,'2026-12-25','2026-12-29',2,'checked_in','Ocean view sunset wing','2026-12-30 06:52:37','2026-12-30 06:52:37'),(8,'RES-2026-1008',3,5,'2026-12-24','2026-12-28',2,'checked_in','Quiet corner room','2026-12-30 06:52:37','2026-12-30 06:52:37'),(9,'RES-2026-1009',4,11,'2026-12-26','2026-12-30',3,'confirmed','Extra rollaway bed','2026-12-30 06:52:37','2026-12-30 06:52:37'),(14,'RES-2026-9109',12,1,'2026-12-30','2027-01-01',2,'confirmed','','2026-12-30 07:47:55','2026-12-30 07:47:55');
/*!40000 ALTER TABLE `reservations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_bills`
--

DROP TABLE IF EXISTS `room_bills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `room_bills` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `reservation_id` bigint(20) unsigned NOT NULL,
  `bill_number` varchar(30) NOT NULL,
  `room_charges` decimal(10,2) NOT NULL DEFAULT 0.00,
  `extras_charges` decimal(10,2) NOT NULL DEFAULT 0.00,
  `tax_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `paid_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `payment_status` enum('unpaid','partial','paid','refunded') NOT NULL DEFAULT 'unpaid',
  `payment_method` enum('cash','card','bank_transfer','online') DEFAULT NULL,
  `issued_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `paid_at` timestamp NULL DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `reservation_id` (`reservation_id`),
  UNIQUE KEY `bill_number` (`bill_number`),
  KEY `idx_room_bills_status` (`payment_status`),
  CONSTRAINT `fk_room_bills_reservation` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_bills`
--

LOCK TABLES `room_bills` WRITE;
/*!40000 ALTER TABLE `room_bills` DISABLE KEYS */;
INSERT INTO `room_bills` VALUES (1,1,'BILL-2026-5001',30000.00,2500.00,3900.00,0.00,36400.00,15000.00,'partial','card','2026-12-30 06:52:37',NULL,'4 nights Standard Garden + Spa','2026-12-30 06:52:37','2026-12-30 06:52:37'),(2,2,'BILL-2026-5002',107500.00,6500.00,13680.00,5000.00,122680.00,122680.00,'paid','online','2026-12-30 06:52:37','2026-12-22 08:45:00','5 nights Beachfront Suite + VIP discount','2026-12-30 06:52:37','2026-12-30 06:52:37'),(3,3,'BILL-2026-5003',50000.00,0.00,6000.00,0.00,56000.00,0.00,'unpaid',NULL,'2026-12-30 06:52:37',NULL,'4 nights Deluxe Ocean View','2026-12-30 06:52:37','2026-12-30 06:52:37'),(4,4,'BILL-2026-5004',15000.00,1500.00,1980.00,0.00,18480.00,18480.00,'paid','cash','2026-12-30 06:52:37','2026-12-20 05:30:00','2 nights Standard Garden + Shuttle','2026-12-30 06:52:37','2026-12-30 06:52:37'),(5,5,'BILL-2026-5005',82500.00,4500.00,10440.00,0.00,97440.00,97440.00,'paid','card','2026-12-30 06:52:37','2026-12-25 05:00:00','5 nights Executive Suite + Lounge','2026-12-30 06:52:37','2026-12-30 06:52:37'),(6,6,'BILL-2026-5006',82500.00,3200.00,10284.00,0.00,95984.00,45000.00,'partial','online','2026-12-30 06:52:37',NULL,'5 nights Executive Suite + Room Service','2026-12-30 06:52:37','2026-12-30 06:52:37'),(7,7,'BILL-2026-5007',50000.00,2200.00,6264.00,0.00,58464.00,58464.00,'paid','card','2026-12-30 06:52:37','2026-12-25 09:30:00','4 nights Deluxe Ocean View','2026-12-30 06:52:37','2026-12-30 06:52:37'),(8,8,'BILL-2026-5008',30000.00,1200.00,3744.00,0.00,34944.00,34944.00,'paid','card','2026-12-30 06:52:37','2026-12-24 08:30:00','4 nights Standard Garden Room','2026-12-30 06:52:37','2026-12-30 06:52:37'),(9,9,'BILL-2026-5009',50000.00,0.00,6000.00,0.00,56000.00,0.00,'unpaid',NULL,'2026-12-30 06:52:37',NULL,'4 nights Deluxe Ocean View','2026-12-30 06:52:37','2026-12-30 06:52:37'),(14,14,'BILL-2026-4368',15000.00,100.00,1812.00,0.00,16912.00,0.00,'unpaid',NULL,'2026-12-30 07:47:55',NULL,'2 night(s), 2 guest(s), CP (Continental Plan (Bed & Breakfast))','2026-12-30 07:47:55','2026-12-30 07:47:55');
/*!40000 ALTER TABLE `room_bills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_photos`
--

DROP TABLE IF EXISTS `room_photos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `room_photos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `room_type_id` bigint(20) unsigned NOT NULL,
  `url` varchar(500) NOT NULL,
  `caption` varchar(200) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_primary` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_room_photos_type` (`room_type_id`,`sort_order`),
  CONSTRAINT `fk_room_photos_room_type` FOREIGN KEY (`room_type_id`) REFERENCES `room_types` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_photos`
--

LOCK TABLES `room_photos` WRITE;
/*!40000 ALTER TABLE `room_photos` DISABLE KEYS */;
INSERT INTO `room_photos` VALUES (1,1,'/assets/rooms/std-garden-1.jpg','Standard Garden Room with private balcony',1,1,'2026-12-30 06:52:38'),(2,1,'/assets/rooms/std-garden-2.jpg','Tropical garden courtyard view',2,0,'2026-12-30 06:52:38'),(3,2,'/assets/rooms/dlx-ocean-1.jpg','Deluxe Ocean View king bedroom',1,1,'2026-12-30 06:52:38'),(4,2,'/assets/rooms/dlx-ocean-2.jpg','Panoramic oceanfront terrace',2,0,'2026-12-30 06:52:38'),(5,3,'/assets/rooms/ste-beach-1.jpg','Beachfront Suite living area',1,1,'2026-12-30 06:52:38'),(6,3,'/assets/rooms/ste-beach-2.jpg','Deep soaking tub & rain shower',2,0,'2026-12-30 06:52:38'),(7,4,'/assets/rooms/vla-cliff-1.jpg','Presidential Cliff Villa infinity pool',1,1,'2026-12-30 06:52:38'),(8,4,'/assets/rooms/vla-cliff-2.jpg','Private sunset dining deck',2,0,'2026-12-30 06:52:38');
/*!40000 ALTER TABLE `room_photos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_types`
--

DROP TABLE IF EXISTS `room_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `room_types` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(20) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `base_rate` decimal(10,2) NOT NULL,
  `max_occupancy` int(10) unsigned NOT NULL DEFAULT 2,
  `amenities` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`amenities`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  CONSTRAINT `chk_room_types_rate` CHECK (`base_rate` >= 0),
  CONSTRAINT `chk_room_types_occ` CHECK (`max_occupancy` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_types`
--

LOCK TABLES `room_types` WRITE;
/*!40000 ALTER TABLE `room_types` DISABLE KEYS */;
INSERT INTO `room_types` VALUES (1,'STD-GDN','Standard Garden Room','Cozy room overlooking the tropical resort gardens with a private balcony.',7500.00,2,'[\"Wi-Fi\", \"Air Conditioning\", \"Garden Balcony\", \"Mini Bar\"]','2026-12-30 06:52:37','2026-12-30 06:52:37'),(2,'DLX-OCN','Deluxe Ocean View','Spacious room with panoramic ocean views, king bed, and rain shower.',12500.00,3,'[\"Wi-Fi\", \"Ocean View\", \"King Bed\", \"Rain Shower\", \"Espresso Machine\"]','2026-12-30 06:52:37','2026-12-30 06:52:37'),(3,'STE-BCH','Beachfront Suite','Direct beach access suite with separate living area and soaking tub.',21500.00,4,'[\"Wi-Fi\", \"Beach Access\", \"Living Room\", \"Soaking Tub\", \"Butler Service\"]','2026-12-30 06:52:37','2026-12-30 06:52:37'),(4,'VLA-CLF','Presidential Cliff Villa','Private infinity pool villa perched on the resort cliffside.',38500.00,6,'[\"Wi-Fi\", \"Private Pool\", \"2 Bedrooms\", \"Private Chef Option\", \"Ocean Panorama\"]','2026-12-30 06:52:37','2026-12-30 06:52:37'),(5,'EXC-STE','Executive Suite','Refined executive suite featuring a private lounge, dedicated workspace, and panoramic resort views.',16500.00,3,'[\"Wi-Fi\", \"Executive Lounge Access\", \"King Bed\", \"Separate Living Area\", \"Workspace\", \"Espresso Machine\"]','2026-12-30 06:52:37','2026-12-30 06:52:37');
/*!40000 ALTER TABLE `room_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rooms`
--

DROP TABLE IF EXISTS `rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `rooms` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `room_number` varchar(20) NOT NULL,
  `room_type_id` bigint(20) unsigned NOT NULL,
  `floor` int(11) NOT NULL DEFAULT 1,
  `status` enum('available','occupied','cleaning','maintenance') NOT NULL DEFAULT 'available',
  `custom_rate` decimal(10,2) DEFAULT NULL,
  `custom_amenities` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`custom_amenities`)),
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `room_number` (`room_number`),
  KEY `idx_rooms_type_status` (`room_type_id`,`status`),
  CONSTRAINT `fk_rooms_room_type` FOREIGN KEY (`room_type_id`) REFERENCES `room_types` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rooms`
--

LOCK TABLES `rooms` WRITE;
/*!40000 ALTER TABLE `rooms` DISABLE KEYS */;
INSERT INTO `rooms` VALUES (1,'101',1,1,'available',6900.00,'[\"Wi-Fi\", \"Air Conditioning\", \"Courtyard Access\", \"Tea & Coffee Maker\"]','Near lobby courtyard','2026-12-30 06:52:37','2026-12-30 06:52:37'),(2,'102',1,1,'occupied',7400.00,'[\"Wi-Fi\", \"Air Conditioning\", \"Garden Balcony\", \"Pillow Menu\", \"Mini Bar\"]','Guest prefers extra pillows','2026-12-30 06:52:37','2026-12-30 06:52:37'),(3,'103',1,1,'maintenance',7200.00,'[\"Wi-Fi\", \"Air Conditioning\", \"Garden View\", \"Work Desk\"]','AC filter replacement scheduled','2026-12-30 06:52:37','2026-12-30 06:52:37'),(4,'104',1,1,'available',7800.00,'[\"Wi-Fi\", \"Air Conditioning\", \"Sunrise Balcony\", \"Mini Bar\", \"Rain Shower\"]','Standard Garden - East wing','2026-12-30 06:52:37','2026-12-30 06:52:37'),(5,'105',1,1,'occupied',8200.00,'[\"Wi-Fi\", \"Air Conditioning\", \"Corner Balcony\", \"Daybed\", \"Mini Bar\"]','Standard Garden - Quiet corner','2026-12-30 06:52:37','2026-12-30 06:52:37'),(6,'106',1,1,'available',8900.00,'[\"Wi-Fi\", \"Air Conditioning\", \"Poolside Patio\", \"Mini Bar\", \"Espresso Machine\"]','Standard Garden - Poolside path','2026-12-30 06:52:37','2026-12-30 06:52:37'),(7,'201',2,2,'available',13500.00,'[\"Wi-Fi\", \"Corner Ocean Panorama\", \"King Bed\", \"Rain Shower\", \"Espresso Machine\"]','Corner ocean view','2026-12-30 06:52:37','2026-12-30 06:52:37'),(8,'202',2,2,'cleaning',11800.00,'[\"Wi-Fi\", \"Ocean View\", \"King Bed\", \"Rain Shower\", \"Mini Bar\"]','Checkout completed at 10:30','2026-12-30 06:52:37','2026-12-30 06:52:37'),(9,'203',2,2,'occupied',12900.00,'[\"Wi-Fi\", \"Sunset Ocean View\", \"King Bed\", \"Private Terrace\", \"Espresso Machine\"]','Deluxe Ocean View - Sunset facing','2026-12-30 06:52:37','2026-12-30 06:52:37'),(10,'204',2,2,'available',14200.00,'[\"Wi-Fi\", \"Ocean View\", \"King Bed\", \"Soaking Tub\", \"Espresso Machine\", \"Lounge Seating\"]','Deluxe Ocean View - King suite','2026-12-30 06:52:37','2026-12-30 06:52:37'),(11,'205',2,2,'occupied',13200.00,'[\"Wi-Fi\", \"Elevated Ocean View\", \"King Bed\", \"Upper Terrace\", \"Rain Shower\"]','Deluxe Ocean View - Upper terrace','2026-12-30 06:52:37','2026-12-30 06:52:37'),(12,'206',2,2,'available',12400.00,'[\"Wi-Fi\", \"Ocean View\", \"King Bed\", \"Connecting Door\", \"Smart TV\"]','Deluxe Ocean View - Connecting door','2026-12-30 06:52:37','2026-12-30 06:52:37'),(13,'301',3,3,'occupied',24500.00,'[\"Wi-Fi\", \"Direct Beach Access\", \"Living Room\", \"Deep Soaking Tub\", \"Butler Service\", \"Private Cabana\"]','Honeymoon setup','2026-12-30 06:52:37','2026-12-30 06:52:37'),(14,'302',5,3,'occupied',18500.00,'[\"Wi-Fi\", \"Executive Lounge Access\", \"King Bed\", \"Corner Living Area\", \"Private Bar\", \"Espresso Machine\"]','Executive Suite - VIP corner','2026-12-30 06:52:37','2026-12-30 06:52:37'),(15,'303',5,3,'available',16200.00,'[\"Wi-Fi\", \"Executive Lounge Access\", \"King Bed\", \"Workspace\", \"Rain Shower\"]','Executive Suite - Lounge proximity','2026-12-30 06:52:37','2026-12-30 06:52:37'),(16,'304',5,3,'occupied',17400.00,'[\"Wi-Fi\", \"Executive Lounge Access\", \"King Bed\", \"Ergonomic Studio\", \"Espresso Machine\", \"Meeting Nook\"]','Executive Suite - Business traveler','2026-12-30 06:52:37','2026-12-30 06:52:37'),(17,'305',5,3,'available',19800.00,'[\"Wi-Fi\", \"Executive Lounge Access\", \"King Bed\", \"Panoramic Terrace\", \"Soaking Tub\", \"Butler Service\"]','Executive Suite - Panoramic terrace','2026-12-30 06:52:37','2026-12-30 06:52:37'),(18,'401',4,4,'available',38500.00,'[\"Wi-Fi\", \"Private Heated Pool\", \"2 Bedrooms\", \"Private Chef Option\", \"Ocean Panorama\", \"Chauffeur Transfer\"]','Pool heated to 29C','2026-12-30 06:52:37','2026-12-30 07:43:22');
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) NOT NULL DEFAULT '',
  `password_hash` varchar(255) NOT NULL,
  `role` enum('guest','admin') NOT NULL DEFAULT 'guest',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Resort Admin','admin@aureliagrand.com','+91 261 555 0199','$2y$10$zcDae0gq2pYDCbTJBYdYjO2pl9chS4Ko1uQ./5EQSiAPe7sZXiexW','admin','2026-12-30 06:53:23','2026-12-30 06:53:23'),(2,'Jash','jash.narola567@gmail.com','+917861908799','$2y$10$HYLVLx01L3167eWG5tQWWOZKWseJQvMn56F8L.97r4XnfSYJTd8L6','guest','2026-12-30 07:20:41','2026-12-30 07:20:41');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'hotel_resort_db'
--

--
-- Dumping routines for database 'hotel_resort_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-30 13:19:14
