<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed. Please run setup.php to initialize.');
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        try {
            $stmt = $pdo->query("
                SELECT t.*, p.name as product_name, p.sku as product_sku, c.name as company_name
                FROM transactions t
                JOIN products p ON t.product_id = p.id
                LEFT JOIN companies c ON p.company_id = c.id
                ORDER BY t.timestamp DESC
            ");
            $transactions = $stmt->fetchAll();
            sendResponse(200, $transactions, 'Transactions fetched successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error fetching transactions.');
        }
        break;

    case 'POST':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['product_id']) || empty($input['type']) || empty($input['quantity']) || empty($input['recorded_by'])) {
            sendResponse(400, [], 'Missing required fields: product_id, type, quantity, recorded_by.');
        }

        $productId = (int)$input['product_id'];
        $type = strtoupper(trim($input['type'])); // 'RESTOCK' or 'SALE'
        $quantity = (int)$input['quantity'];
        $recorded_by = trim($input['recorded_by']);
        $notes = isset($input['notes']) ? trim($input['notes']) : null;

        if ($type !== 'RESTOCK' && $type !== 'SALE') {
            sendResponse(400, [], "Invalid transaction type '$type'. Must be 'RESTOCK' or 'SALE'.");
        }

        if ($quantity <= 0) {
            sendResponse(400, [], 'Transaction quantity must be greater than zero.');
        }

        try {
            $pdo->beginTransaction();

            $stmt = $pdo->prepare("SELECT name, sku, stock_level, unit_price FROM products WHERE id = ? FOR UPDATE");
            $stmt->execute([$productId]);
            $product = $stmt->fetch();

            if (!$product) {
                $pdo->rollBack();
                sendResponse(404, [], 'Product not found.');
            }

            $currentStock = (int)$product['stock_level'];
            $unitPrice = isset($input['unit_price']) ? (float)$input['unit_price'] : (float)$product['unit_price'];
            $newStock = $currentStock;
            $totalAmount = 0.00;

            if ($type === 'RESTOCK') {
                $newStock += $quantity;
            } else { // 'SALE'
                if ($quantity > $currentStock) {
                    $pdo->rollBack();
                    sendResponse(400, [], "Insufficient stock. Cannot issue $quantity units of '{$product['name']}'. Only $currentStock left.");
                }
                $newStock -= $quantity;
                $totalAmount = $quantity * $unitPrice;
            }

            $updateStmt = $pdo->prepare("UPDATE products SET stock_level = ? WHERE id = ?");
            $updateStmt->execute([$newStock, $productId]);

            $insertTx = $pdo->prepare("
                INSERT INTO transactions (product_id, type, quantity, unit_price, total_amount, recorded_by, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $insertTx->execute([$productId, $type, $quantity, $unitPrice, $totalAmount, $recorded_by, $notes]);

            $logAction = ($type === 'RESTOCK') ? "restocked $quantity units" : "sold $quantity units";
            $logMsg = "$recorded_by $logAction of product \"{$product['name']}\" (SKU: {$product['sku']}). New stock level: $newStock.";
            
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['Inventory', $logMsg]);

            $pdo->commit();

            sendResponse(201, [
                'product_id' => $productId,
                'type' => $type,
                'quantity' => $quantity,
                'new_stock' => $newStock,
                'total_amount' => $totalAmount
            ], 'Stock transaction processed successfully.');

        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            sendResponse(500, ['error' => $e->getMessage()], 'Error processing stock transaction.');
        }
        break;

    case 'PUT':
        // Update transaction prices
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['product_id']) || empty($input['date']) || !isset($input['unit_price'])) {
            sendResponse(400, [], 'Missing required fields: product_id, date, unit_price.');
        }

        $productId = (int)$input['product_id'];
        $date = trim($input['date']);
        $unitPrice = (float)$input['unit_price'];

        try {
            $pdo->beginTransaction();

            // Find all SALE transactions for this product on this date
            // The date could be in the timestamp OR in the notes (e.g. 'for 2026-06-25')
            $stmt = $pdo->prepare("
                UPDATE transactions 
                SET unit_price = ?, total_amount = quantity * ? 
                WHERE product_id = ? 
                AND type = 'SALE' 
                AND (DATE(timestamp) = ? OR notes LIKE ?)
            ");
            $likeDate = "%for $date%";
            $stmt->execute([$unitPrice, $unitPrice, $productId, $date, $likeDate]);
            $updatedRows = $stmt->rowCount();

            $pdo->commit();
            sendResponse(200, ['updated_rows' => $updatedRows], 'Transaction prices updated successfully.');
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            sendResponse(500, ['error' => $e->getMessage()], 'Error updating transactions.');
        }
        break;

    default:
        sendResponse(405, [], 'Method not allowed.');
        break;
}
