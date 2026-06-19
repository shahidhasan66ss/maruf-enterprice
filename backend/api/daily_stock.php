<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed.');
}

$method = $_SERVER['REQUEST_METHOD'];

/**
 * Get or create daily stock record for a product on a specific date.
 * Implements carryover logic from the most recent previous day.
 */
function getOrCreateDailyRecord($pdo, $productId, $date) {
    // Check if record already exists
    $stmt = $pdo->prepare("SELECT * FROM daily_stock WHERE product_id = ? AND date = ?");
    $stmt->execute([$productId, $date]);
    $record = $stmt->fetch();
    
    if ($record) {
        return $record;
    }
    
    // Find the most recent previous record for carryover
    $prevStmt = $pdo->prepare("
        SELECT closing_stock FROM daily_stock 
        WHERE product_id = ? AND date < ? 
        ORDER BY date DESC LIMIT 1
    ");
    $prevStmt->execute([$productId, $date]);
    $prev = $prevStmt->fetch();
    
    if ($prev) {
        $openingStock = (int)$prev['closing_stock'];
    } else {
        // No previous daily record — use product's current stock_level
        $prodStmt = $pdo->prepare("SELECT stock_level FROM products WHERE id = ?");
        $prodStmt->execute([$productId]);
        $product = $prodStmt->fetch();
        $openingStock = $product ? (int)$product['stock_level'] : 0;
    }
    
    // Create new daily record with carryover
    $insertStmt = $pdo->prepare("
        INSERT INTO daily_stock (product_id, date, opening_stock, stock_in, stock_out, closing_stock)
        VALUES (?, ?, ?, 0, 0, ?)
    ");
    $insertStmt->execute([$productId, $date, $openingStock, $openingStock]);
    
    // Return the newly created record
    $stmt->execute([$productId, $date]);
    return $stmt->fetch();
}

switch ($method) {
    case 'GET':
        try {
            $date = isset($_GET['date']) ? $_GET['date'] : date('Y-m-d');
            
            // Validate date format
            $dateObj = DateTime::createFromFormat('Y-m-d', $date);
            if (!$dateObj || $dateObj->format('Y-m-d') !== $date) {
                sendResponse(400, [], 'Invalid date format. Use YYYY-MM-DD.');
            }
            
            // Get all products
            $productsStmt = $pdo->query("
                SELECT p.id, p.name, p.sku, p.image, p.unit_price, p.stock_level, p.min_stock,
                       c.name as company_name
                FROM products p
                LEFT JOIN companies c ON p.company_id = c.id
                ORDER BY p.name ASC
            ");
            $products = $productsStmt->fetchAll();
            
            $dailyRecords = [];
            foreach ($products as $product) {
                $record = getOrCreateDailyRecord($pdo, $product['id'], $date);
                $dailyRecords[] = [
                    'id' => $record['id'],
                    'product_id' => $product['id'],
                    'product_name' => $product['name'],
                    'product_sku' => $product['sku'],
                    'product_image' => $product['image'],
                    'company_name' => $product['company_name'],
                    'unit_price' => $product['unit_price'],
                    'min_stock' => $product['min_stock'],
                    'date' => $date,
                    'opening_stock' => (int)$record['opening_stock'],
                    'stock_in' => (int)$record['stock_in'],
                    'stock_out' => (int)$record['stock_out'],
                    'closing_stock' => (int)$record['closing_stock'],
                    'recorded_by' => $record['recorded_by'],
                    'updated_at' => $record['updated_at']
                ];
            }
            
            // Calculate summary
            $summary = [
                'total_opening' => array_sum(array_column($dailyRecords, 'opening_stock')),
                'total_in' => array_sum(array_column($dailyRecords, 'stock_in')),
                'total_out' => array_sum(array_column($dailyRecords, 'stock_out')),
                'total_closing' => array_sum(array_column($dailyRecords, 'closing_stock')),
                'date' => $date,
                'product_count' => count($dailyRecords)
            ];
            
            sendResponse(200, [
                'records' => $dailyRecords,
                'summary' => $summary
            ], 'Daily stock fetched successfully.');
            
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error fetching daily stock.');
        }
        break;
    
    case 'POST':
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!$input || empty($input['product_id']) || empty($input['type']) || empty($input['quantity'])) {
            sendResponse(400, [], 'Missing required fields: product_id, type, quantity.');
        }
        
        $productId = (int)$input['product_id'];
        $type = strtoupper(trim($input['type'])); // 'IN' or 'OUT'
        $quantity = (int)$input['quantity'];
        $date = isset($input['date']) ? $input['date'] : date('Y-m-d');
        $recordedBy = isset($input['recorded_by']) ? trim($input['recorded_by']) : 'System';
        $notes = isset($input['notes']) ? trim($input['notes']) : null;
        
        if ($type !== 'IN' && $type !== 'OUT') {
            sendResponse(400, [], "Invalid type. Must be 'IN' or 'OUT'.");
        }
        
        if ($quantity <= 0) {
            sendResponse(400, [], 'Quantity must be greater than 0.');
        }
        
        try {
            $pdo->beginTransaction();
            
            // Verify product exists
            $prodStmt = $pdo->prepare("SELECT name, sku, stock_level FROM products WHERE id = ? FOR UPDATE");
            $prodStmt->execute([$productId]);
            $product = $prodStmt->fetch();
            
            if (!$product) {
                $pdo->rollBack();
                sendResponse(404, [], 'Product not found.');
            }
            
            // Get or create daily record
            $record = getOrCreateDailyRecord($pdo, $productId, $date);
            
            $stockIn = (int)$record['stock_in'];
            $stockOut = (int)$record['stock_out'];
            $openingStock = (int)$record['opening_stock'];
            
            if ($type === 'IN') {
                $stockIn += $quantity;
            } else {
                $stockOut += $quantity;
            }
            
            $closingStock = $openingStock + $stockIn - $stockOut;
            
            if ($closingStock < 0) {
                $pdo->rollBack();
                sendResponse(400, [], "Cannot stock out $quantity units. Would result in negative closing stock.");
            }
            
            // Update daily stock record
            $updateStmt = $pdo->prepare("
                UPDATE daily_stock 
                SET stock_in = ?, stock_out = ?, closing_stock = ?, recorded_by = ?, notes = ?
                WHERE product_id = ? AND date = ?
            ");
            $updateStmt->execute([$stockIn, $stockOut, $closingStock, $recordedBy, $notes, $productId, $date]);
            
            // Also update the product's main stock_level
            $currentStock = (int)$product['stock_level'];
            if ($type === 'IN') {
                $newStock = $currentStock + $quantity;
            } else {
                $newStock = $currentStock - $quantity;
                if ($newStock < 0) {
                    $pdo->rollBack();
                    sendResponse(400, [], "Insufficient main stock. Only $currentStock units available.");
                }
            }
            
            $pdo->prepare("UPDATE products SET stock_level = ? WHERE id = ?")->execute([$newStock, $productId]);
            
            // Also create a transaction record for consistency
            $txType = ($type === 'IN') ? 'RESTOCK' : 'SALE';
            // Get unit price
            $priceStmt = $pdo->prepare("SELECT unit_price FROM products WHERE id = ?");
            $priceStmt->execute([$productId]);
            $priceRow = $priceStmt->fetch();
            $unitPrice = $priceRow ? (float)$priceRow['unit_price'] : 0;
            $totalAmount = ($type === 'OUT') ? $quantity * $unitPrice : 0;
            
            $txStmt = $pdo->prepare("
                INSERT INTO transactions (product_id, type, quantity, unit_price, total_amount, recorded_by, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $txStmt->execute([$productId, $txType, $quantity, $unitPrice, $totalAmount, $recordedBy, 
                'Daily stock ' . strtolower($type) . ($notes ? ": $notes" : '')]);
            
            // Log activity
            $action = $type === 'IN' ? "stocked in $quantity units" : "stocked out $quantity units";
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute([$recordedBy, "$action of \"{$product['name']}\" (SKU: {$product['sku']}) on $date. Closing stock: $closingStock"]);
            
            $pdo->commit();
            
            sendResponse(201, [
                'product_id' => $productId,
                'date' => $date,
                'type' => $type,
                'quantity' => $quantity,
                'opening_stock' => $openingStock,
                'stock_in' => $stockIn,
                'stock_out' => $stockOut,
                'closing_stock' => $closingStock,
                'main_stock_level' => $newStock
            ], 'Daily stock updated successfully.');
            
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            sendResponse(500, ['error' => $e->getMessage()], 'Error updating daily stock.');
        }
        break;
    
    default:
        sendResponse(405, [], 'Method not allowed.');
        break;
}
