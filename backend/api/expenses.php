<?php
require_once __DIR__ . '/../config/bootstrap.php';


if ($_SERVER['REQUEST_METHOD'] === 'GET' || $_SERVER['REQUEST_METHOD'] === 'POST') {
    $pdo = getDBConnection();
    // Ensure table exists
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS expenses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            date DATE NOT NULL,
            category VARCHAR(100) NOT NULL,
            amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
            notes TEXT,
            recorded_by VARCHAR(50),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )");
    } catch(PDOException $e) {
        error_log("Failed to create expenses table: " . $e->getMessage());
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $date = $_GET['date'] ?? date('Y-m-d');
    
    $stmt = $pdo->prepare("SELECT * FROM expenses WHERE date = :date ORDER BY created_at DESC");
    $stmt->execute(['date' => $date]);
    $expenses = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    $stmtTotal = $pdo->prepare("SELECT SUM(amount) as total FROM expenses WHERE date = :date");
    $stmtTotal->execute(['date' => $date]);
    $total = $stmtTotal->fetchColumn() ?: 0;
    
    sendResponse(200, [
        'date' => $date,
        'expenses' => $expenses,
        'total' => (float)$total
    ], 'Expenses fetched successfully.');
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $date = $data['date'] ?? date('Y-m-d');
    $category = $data['category'] ?? '';
    $amount = isset($data['amount']) ? (float)$data['amount'] : 0;
    $notes = $data['notes'] ?? '';
    $recorded_by = 'System User';
    
    if (empty($category) || $amount < 0) {
        sendResponse(400, [], 'Category and a valid amount are required.');
    }
    
    $pdo = getDBConnection();
    
    // Check if expense already exists for this date and category
    $checkStmt = $pdo->prepare("SELECT id FROM expenses WHERE date = :date AND category = :category");
    $checkStmt->execute(['date' => $date, 'category' => $category]);
    $existingId = $checkStmt->fetchColumn();
    
    if ($existingId) {
        // UPDATE existing
        $updateStmt = $pdo->prepare("UPDATE expenses SET amount = :amount, notes = :notes, recorded_by = :recorded_by, created_at = CURRENT_TIMESTAMP WHERE id = :id");
        $updateStmt->execute([
            'amount' => $amount,
            'notes' => $notes,
            'recorded_by' => $recorded_by,
            'id' => $existingId
        ]);
        $id = $existingId;
    } else {
        // INSERT new
        $insertStmt = $pdo->prepare("INSERT INTO expenses (date, category, amount, notes, recorded_by) VALUES (:date, :category, :amount, :notes, :recorded_by)");
        $insertStmt->execute([
            'date' => $date,
            'category' => $category,
            'amount' => $amount,
            'notes' => $notes,
            'recorded_by' => $recorded_by
        ]);
        $id = $pdo->lastInsertId();
    }
    
    sendResponse(201, [
        'id' => $id,
        'date' => $date,
        'category' => $category,
        'amount' => $amount,
        'notes' => $notes,
        'recorded_by' => $recorded_by
    ], 'Expense recorded successfully.');
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) sendResponse(400, [], 'Expense ID is required.');
    
    $pdo = getDBConnection();
    $stmt = $pdo->prepare("DELETE FROM expenses WHERE id = :id");
    $stmt->execute(['id' => $id]);
    
    sendResponse(200, [], 'Expense deleted successfully.');
}

sendResponse(405, [], 'Method Not Allowed');
