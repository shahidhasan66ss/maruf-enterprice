-- SQL Database Schema for Adiba Enterprise Wholesale Dealership Management System

-- Note: In shared hosting environments (like Hostinger), you create the database via the control panel.
-- Therefore, CREATE DATABASE and USE statements are commented out.
-- CREATE DATABASE IF NOT EXISTS `adiba_enterprise` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE `adiba_enterprise`;

DROP TABLE IF EXISTS `expenses`;
DROP TABLE IF EXISTS `daily_stock`;
DROP TABLE IF EXISTS `activities`;
DROP TABLE IF EXISTS `transactions`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `companies`;
DROP TABLE IF EXISTS `users`;

-- 0. Users Table (Authentication)
CREATE TABLE IF NOT EXISTS `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `token` VARCHAR(255) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. Companies Table
CREATE TABLE IF NOT EXISTS `companies` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL UNIQUE,
    `image` VARCHAR(255) DEFAULT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Products Table
CREATE TABLE IF NOT EXISTS `products` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `company_id` INT NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `sku` VARCHAR(50) NOT NULL UNIQUE,
    `stock_level` INT NOT NULL DEFAULT 0,
    `min_stock` INT NOT NULL DEFAULT 5, -- Alert threshold
    `image` VARCHAR(255) DEFAULT NULL,
    `unit_price` DECIMAL(10, 2) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_products_company` FOREIGN KEY (`company_id`)
        REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Stock Transactions Table
CREATE TABLE IF NOT EXISTS `transactions` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `product_id` INT NOT NULL,
    `type` VARCHAR(15) NOT NULL, -- 'RESTOCK' or 'SALE'
    `quantity` INT NOT NULL,
    `unit_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `total_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `recorded_by` VARCHAR(100) NOT NULL,
    `notes` TEXT DEFAULT NULL,
    `timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_transactions_product` FOREIGN KEY (`product_id`) 
        REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Activity Logs Table
CREATE TABLE IF NOT EXISTS `activities` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_name` VARCHAR(100) NOT NULL,
    `action` VARCHAR(255) NOT NULL,
    `timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Daily Stock Tracking Table
CREATE TABLE IF NOT EXISTS `daily_stock` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `product_id` INT NOT NULL,
    `date` DATE NOT NULL,
    `opening_stock` INT NOT NULL DEFAULT 0,
    `stock_in` INT NOT NULL DEFAULT 0,
    `stock_out` INT NOT NULL DEFAULT 0,
    `closing_stock` INT NOT NULL DEFAULT 0,
    `recorded_by` VARCHAR(100) DEFAULT 'System',
    `notes` TEXT DEFAULT NULL,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `unique_product_date` (`product_id`, `date`),
    CONSTRAINT `fk_daily_stock_product` FOREIGN KEY (`product_id`)
        REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Daily Expenses Table
CREATE TABLE IF NOT EXISTS `expenses` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `date` DATE NOT NULL,
    `category` VARCHAR(100) NOT NULL,
    `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `notes` TEXT DEFAULT NULL,
    `recorded_by` VARCHAR(100) DEFAULT 'System',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial users
-- password is 'password'
INSERT INTO `users` (`username`, `password_hash`) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi')
ON DUPLICATE KEY UPDATE `id`=`id`;

-- Seed initial companies
INSERT INTO `companies` (`name`) VALUES
('PRAN'),
('Square'),
('Akij Food & Beverage'),
('Meghna Group')
ON DUPLICATE KEY UPDATE `id`=`id`;

-- Seed initial products
INSERT INTO `products` (`company_id`, `name`, `sku`, `stock_level`, `min_stock`, `unit_price`) VALUES
(1, 'PRAN Mango Juice 250ml', 'PRN-MJUICE-250', 500, 50, 25.00),
(1, 'PRAN Frooto 500ml', 'PRN-FRT-500', 300, 30, 45.00),
(2, 'Square Toiletries Radhuni Masala', 'SQR-RDN-MSL', 150, 20, 60.00),
(2, 'Chaka Washing Powder 500g', 'SQR-CHK-500', 200, 25, 70.00),
(3, 'Mojo Cola 500ml', 'AKJ-MOJ-500', 400, 40, 35.00),
(4, 'Fresh Drinking Water 1L', 'MGH-FRSH-1L', 1000, 100, 20.00)
ON DUPLICATE KEY UPDATE `id`=`id`;

-- Seed initial transactions
INSERT INTO `transactions` (`product_id`, `type`, `quantity`, `unit_price`, `total_amount`, `recorded_by`, `notes`) VALUES
(1, 'RESTOCK', 550, 25.00, 0.00, 'System', 'Initial restock'),
(1, 'SALE', 50, 25.00, 1250.00, 'Adiba Rahman', 'Daily shop sales'),
(2, 'RESTOCK', 300, 45.00, 0.00, 'System', 'Initial restock'),
(3, 'RESTOCK', 200, 60.00, 0.00, 'System', 'Initial restock'),
(3, 'SALE', 50, 60.00, 3000.00, 'Adiba Rahman', 'Wholesale order'),
(4, 'RESTOCK', 250, 70.00, 0.00, 'System', 'Initial restock'),
(4, 'SALE', 50, 70.00, 3500.00, 'Sophia Chen', 'Supermarket supply'),
(5, 'RESTOCK', 500, 35.00, 0.00, 'System', 'Initial restock'),
(5, 'SALE', 100, 35.00, 3500.00, 'Shahidul Islam', 'Daily sales'),
(6, 'RESTOCK', 1000, 20.00, 0.00, 'System', 'Initial restock')
ON DUPLICATE KEY UPDATE `id`=`id`;

-- Seed initial activities
INSERT INTO `activities` (`user_name`, `action`) VALUES
('System Installer', 'Database initialized and seeded successfully for Wholesale Dealership.');
