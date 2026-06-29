<?php
// ============================================================
// STEP 1: Update this with your Hostinger MySQL credentials
// Get these from: Hostinger hPanel > Databases > MySQL Databases
// ============================================================
define('DB_HOST', 'localhost');           // Usually 'localhost' on Hostinger
define('DB_USER', 'u123456789_adiba');    // Your Hostinger DB username
define('DB_PASS', 'YourStrongPassword'); // Your Hostinger DB password
define('DB_NAME', 'u123456789_enterprise'); // Your Hostinger DB name

/**
 * Establishes a PDO connection to the MySQL server.
 * 
 * @param bool $includeDbName Whether to select the specific database
 * @return PDO|null The PDO instance or null on connection failure
 */
function getDBConnection($includeDbName = true) {
    $dsn = "mysql:host=" . DB_HOST . ";charset=utf8mb4";
    if ($includeDbName) {
        $dsn .= ";dbname=" . DB_NAME;
    }
    
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        return $pdo;
    } catch (PDOException $e) {
        return null;
    }
}
