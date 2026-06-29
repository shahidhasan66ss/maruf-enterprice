<?php
// Database configuration
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', ''); // Default empty password for local XAMPP/Laragon
define('DB_NAME', 'adiba_enterprise');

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
        // Return null and let the API helper handle custom error responses
        return null;
    }
}
