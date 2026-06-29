<?php
// RUN THIS ONCE ON HOSTINGER TO UPDATE THE LIVE DATABASE
require_once __DIR__ . '/config/bootstrap.php';

try {
    $pdo = getDBConnection();
    
    // Add the new expenses table safely
    $sql = "
        CREATE TABLE IF NOT EXISTS `expenses` (
            `id` INT AUTO_INCREMENT PRIMARY KEY,
            `date` DATE NOT NULL,
            `category` VARCHAR(100) NOT NULL,
            `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            `notes` TEXT DEFAULT NULL,
            `recorded_by` VARCHAR(100) DEFAULT 'System',
            `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($sql);
    
    echo "<h1>Database Update Successful!</h1>";
    echo "<p>The 'expenses' table has been successfully created. You can now use the Daily Expense feature.</p>";
    echo "<p style='color:red'>Security Note: You may safely delete this file (update_db.php) from the server now.</p>";

} catch (PDOException $e) {
    echo "<h1>Database Update Failed!</h1>";
    echo "<p>Error: " . htmlspecialchars($e->getMessage()) . "</p>";
}
