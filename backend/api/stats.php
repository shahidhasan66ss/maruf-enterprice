<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed. Please run setup.php to initialize.');
}

try {
    $companyId = isset($_GET['company_id']) ? (int)$_GET['company_id'] : null;
    $companyFilter = $companyId ? "WHERE company_id = $companyId" : "";
    $companyFilterTx = $companyId ? "JOIN products p ON t.product_id = p.id WHERE p.company_id = $companyId" : "";

    // 1. Get total distinct products cataloged
    $stmt = $pdo->query("SELECT COUNT(*) FROM products $companyFilter");
    $totalProducts = (int)$stmt->fetchColumn();

    // 2. Get count of products running under critical safety stock level
    $stmt = $pdo->query("SELECT COUNT(*) FROM products " . ($companyId ? "WHERE company_id = $companyId AND" : "WHERE") . " stock_level <= min_stock");
    $lowStockCount = (int)$stmt->fetchColumn();

    // 3. Calculate total capital valuation of warehouse stock
    $stmt = $pdo->query("SELECT SUM(stock_level * unit_price) FROM products $companyFilter");
    $totalStockValue = (float)$stmt->fetchColumn();

    // 4. Calculate total sales amount today
    $salesQuery = "SELECT SUM(total_amount) FROM transactions t ";
    if ($companyId) {
        $salesQuery .= "JOIN products p ON t.product_id = p.id WHERE p.company_id = $companyId AND t.type = 'SALE' AND DATE(t.timestamp) = CURRENT_DATE()";
    } else {
        $salesQuery .= "WHERE t.type = 'SALE' AND DATE(t.timestamp) = CURRENT_DATE()";
    }
    $stmt = $pdo->query($salesQuery);
    $salesToday = (float)$stmt->fetchColumn();

    // 5. Get recent activities log feed
    $stmt = $pdo->query("SELECT * FROM activities ORDER BY timestamp DESC LIMIT 8");
    $activities = $stmt->fetchAll();

    // 6. Get detailed list of low stock items
    $lowStockQuery = "SELECT p.*, c.name as company_name FROM products p LEFT JOIN companies c ON p.company_id = c.id ";
    $lowStockQuery .= ($companyId ? "WHERE p.company_id = $companyId AND p.stock_level <= p.min_stock " : "WHERE p.stock_level <= p.min_stock ");
    $lowStockQuery .= "ORDER BY p.stock_level ASC LIMIT 5";
    $stmt = $pdo->query($lowStockQuery);
    $lowStockProducts = $stmt->fetchAll();

    // 7. Get total companies
    $stmt = $pdo->query("SELECT COUNT(*) FROM companies");
    $totalCompanies = (int)$stmt->fetchColumn();

    sendResponse(200, [
        'stats' => [
            'total_products' => $totalProducts,
            'low_stock_count' => $lowStockCount,
            'total_stock_value' => $totalStockValue,
            'sales_today' => $salesToday,
            'total_companies' => $totalCompanies
        ],
        'activities' => $activities,
        'low_stock_products' => $lowStockProducts
    ], 'Dashboard stats fetched successfully.');

} catch (PDOException $e) {
    sendResponse(500, ['error' => $e->getMessage()], 'Error fetching dashboard stats.');
}
