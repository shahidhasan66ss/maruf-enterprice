<?php
// Initialize headers and load DB config
require_once __DIR__ . '/config/bootstrap.php';

// ============================================================
// 🔒 SECURITY GATE — Setup is locked behind a secret key
// ============================================================
// To run setup, visit: /setup.php?key=YOUR_SECRET_KEY_HERE
// Change SETUP_SECRET_KEY below to something long and random
// before deploying to a live server.
// ============================================================
define('SETUP_SECRET_KEY', 'adiba_setup_2025_xK9p!qZ#wL');

$providedKey = $_GET['key'] ?? '';

if (empty($providedKey) || $providedKey !== SETUP_SECRET_KEY) {
    http_response_code(403);
    echo json_encode([
        'status' => 'error',
        'message' => 'Forbidden. Setup requires a valid secret key. Contact the system administrator.'
    ]);
    exit();
}

try {
    // 1. First connect to MySQL without selecting database to check connection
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

    // ============================================================
    // 🔒 ONE-TIME GUARD — Refuse to run if real data already exists
    // ============================================================
    // Check if any user-created data (non-seed transactions) exists.
    // If the database has more than 10 transactions, it's a live system
    // and we refuse to wipe it to protect real data.
    try {
        $countStmt = $pdo->query("SELECT COUNT(*) FROM `transactions`");
        $txCount = (int)$countStmt->fetchColumn();

        if ($txCount > 10) {
            sendResponse(403, [
                'protected' => true,
                'transaction_count' => $txCount
            ], 'Setup refused: Live data detected (' . $txCount . ' transactions exist). This database appears to contain real business data. To reset, you must manually run the schema.sql file via phpMyAdmin or MySQL CLI after backing up your data.');
        }
    } catch (PDOException $e) {
        // Table doesn't exist yet — fresh install, continue normally
    }

    // 4. Load schema.sql and execute SQL queries
    $schemaPath = __DIR__ . '/schema.sql';
    if (!file_exists($schemaPath)) {
        sendResponse(500, [], 'schema.sql file not found. Database setup failed.');
    }

    $sql = file_get_contents($schemaPath);
    
    // Strip comments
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
