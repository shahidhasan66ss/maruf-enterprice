<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed.');
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $companyId = isset($_GET['company_id']) ? (int)$_GET['company_id'] : null;
        $startDate = isset($_GET['start_date']) ? $_GET['start_date'] : date('Y-m-d', strtotime('-30 days'));
        $endDate = isset($_GET['end_date']) ? $_GET['end_date'] : date('Y-m-d');

        // Query to get daily sales aggregated by day and product
        $sql = "
            SELECT 
                DATE(t.timestamp) as sale_date,
                p.id as product_id,
                p.name as product_name,
                p.sku as product_sku,
                c.name as company_name,
                SUM(t.quantity) as total_quantity_sold,
                SUM(t.total_amount) as total_sales_amount
            FROM transactions t
            JOIN products p ON t.product_id = p.id
            LEFT JOIN companies c ON p.company_id = c.id
            WHERE t.type = 'SALE' 
              AND DATE(t.timestamp) >= ? 
              AND DATE(t.timestamp) <= ?
        ";

        $params = [$startDate, $endDate];

        if ($companyId) {
            $sql .= " AND p.company_id = ?";
            $params[] = $companyId;
        }

        $sql .= " GROUP BY DATE(t.timestamp), p.id, p.name, p.sku, c.name ";
        $sql .= " ORDER BY sale_date DESC, c.name ASC, p.name ASC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $reportData = $stmt->fetchAll();

        // Also get overall totals for the period
        $summarySql = "
            SELECT 
                SUM(t.quantity) as grand_total_quantity,
                SUM(t.total_amount) as grand_total_sales
            FROM transactions t
            JOIN products p ON t.product_id = p.id
            WHERE t.type = 'SALE' 
              AND DATE(t.timestamp) >= ? 
              AND DATE(t.timestamp) <= ?
        ";
        
        $summaryParams = [$startDate, $endDate];
        if ($companyId) {
            $summarySql .= " AND p.company_id = ?";
            $summaryParams[] = $companyId;
        }

        $stmtSummary = $pdo->prepare($summarySql);
        $stmtSummary->execute($summaryParams);
        $summaryData = $stmtSummary->fetch();

        sendResponse(200, [
            'report_data' => $reportData,
            'summary' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'grand_total_quantity' => (int)$summaryData['grand_total_quantity'],
                'grand_total_sales' => (float)$summaryData['grand_total_sales']
            ]
        ], 'Report generated successfully.');

    } catch (PDOException $e) {
        sendResponse(500, ['error' => $e->getMessage()], 'Error generating report.');
    }
} else {
    sendResponse(405, [], 'Method not allowed.');
}
