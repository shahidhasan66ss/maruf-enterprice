<?php
// Initialize headers and load DB config
require_once __DIR__ . '/config/bootstrap.php';

try {
    // 1. First connect to MySQL without selecting database to check connection and create database
    $pdo = getDBConnection(false);
    if (!$pdo) {
        sendResponse(500, [
            'connected' => false,
            'reason' => 'Could not connect to MySQL server. Please ensure MySQL is running (e.g. via XAMPP) and the username/password are correct.'
        ], 'MySQL connection failed.');
    }

    // 2. Create the database if it doesn't exist
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");

    // 3. Connect to the created database
    $pdo = getDBConnection(true);
    if (!$pdo) {
        sendResponse(500, [
            'connected' => false,
            'reason' => 'Database created but failed to select database "' . DB_NAME . '".'
        ], 'Database selection failed.');
    }

    // 4. Load schema.sql and execute SQL queries
    $schemaPath = __DIR__ . '/schema.sql';
    if (!file_exists($schemaPath)) {
        sendResponse(500, [], 'schema.sql file not found. Database setup failed.');
    }

    $sql = file_get_contents($schemaPath);
    
    // Split SQL file into individual statements by delimiter
    // Remove comments
    $sql = preg_replace('/--.*\n/', '', $sql);
    $sql = preg_replace('/\/\*.*?\*\//s', '', $sql);
    
    $statements = array_filter(array_map('trim', explode(';', $sql)));
    
    $executedCount = 0;
    foreach ($statements as $statement) {
        if (!empty($statement)) {
            $pdo->exec($statement);
            $executedCount++;
        }
    }

    sendResponse(200, [
        'connected' => true,
        'database' => DB_NAME,
        'statements_executed' => $executedCount
    ], 'Database setup completed successfully!');

} catch (PDOException $e) {
    sendResponse(500, [
        'connected' => false,
        'error' => $e->getMessage()
    ], 'An error occurred during database setup.');
}
