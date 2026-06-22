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
            $companyId = isset($_GET['company_id']) ? (int)$_GET['company_id'] : null;
            
            $sql = "SELECT p.*, c.name as company_name 
                    FROM products p 
                    LEFT JOIN companies c ON p.company_id = c.id";
            
            if ($companyId) {
                $sql .= " WHERE p.company_id = ?";
                $sql .= " ORDER BY p.name ASC";
                $stmt = $pdo->prepare($sql);
                $stmt->execute([$companyId]);
            } else {
                $sql .= " ORDER BY p.name ASC";
                $stmt = $pdo->query($sql);
            }
            
            $products = $stmt->fetchAll();
            sendResponse(200, $products, 'Products fetched successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error fetching products.');
        }
        break;

    case 'POST':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['name']) || empty($input['sku']) || empty($input['company_id']) || !isset($input['unit_price'])) {
            sendResponse(400, [], 'Missing required fields: name, sku, company_id, unit_price.');
        }

        $name = trim($input['name']);
        $sku = strtoupper(trim($input['sku']));
        $company_id = (int)$input['company_id'];
        $unit_price = (float)$input['unit_price'];
        $stock_level = isset($input['stock_level']) ? (int)$input['stock_level'] : 0;
        $min_stock = isset($input['min_stock']) ? (int)$input['min_stock'] : 5;
        $image = isset($input['image']) ? trim($input['image']) : null;

        // Validations
        if ($unit_price < 0 || $stock_level < 0 || $min_stock < 0) {
            sendResponse(400, [], 'Price, Stock level, and safety stock cannot be negative.');
        }

        try {
            // Check if SKU already exists
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM products WHERE sku = ?");
            $stmt->execute([$sku]);
            if ($stmt->fetchColumn() > 0) {
                sendResponse(400, [], "Product with SKU '$sku' already exists.");
            }

            // Check if company exists
            $stmt = $pdo->prepare("SELECT name FROM companies WHERE id = ?");
            $stmt->execute([$company_id]);
            $company = $stmt->fetch();
            if (!$company) {
                sendResponse(400, [], "Company does not exist.");
            }

            $stmt = $pdo->prepare("
                INSERT INTO products (company_id, name, sku, stock_level, min_stock, image, unit_price)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$company_id, $name, $sku, $stock_level, $min_stock, $image, $unit_price]);
            $productId = $pdo->lastInsertId();

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Cataloged new product: $name ($sku) under {$company['name']}"]);

            // Log initial stock transaction if stock > 0
            if ($stock_level > 0) {
                $txStmt = $pdo->prepare("
                    INSERT INTO transactions (product_id, type, quantity, unit_price, total_amount, recorded_by, notes)
                    VALUES (?, 'RESTOCK', ?, ?, 0.00, 'System', 'Initial stock level adjustment')
                ");
                $txStmt->execute([$productId, $stock_level, $unit_price]);
            }

            sendResponse(201, [
                'id' => $productId,
                'name' => $name,
                'sku' => $sku,
                'company_id' => $company_id,
                'company_name' => $company['name'],
                'stock_level' => $stock_level,
                'min_stock' => $min_stock,
                'image' => $image,
                'unit_price' => $unit_price
            ], 'Product added to inventory catalog successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error adding product.');
        }
        break;

    case 'PUT':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['id'])) {
            sendResponse(400, [], 'Missing product ID.');
        }

        $id = (int)$input['id'];

        try {
            // Fetch current product state
            $checkStmt = $pdo->prepare("SELECT * FROM products WHERE id = ?");
            $checkStmt->execute([$id]);
            $currentProduct = $checkStmt->fetch();

            if (!$currentProduct) {
                sendResponse(404, [], 'Product not found.');
            }

            $name = isset($input['name']) ? trim($input['name']) : $currentProduct['name'];
            $sku = isset($input['sku']) ? strtoupper(trim($input['sku'])) : $currentProduct['sku'];
            $company_id = isset($input['company_id']) ? (int)$input['company_id'] : (int)$currentProduct['company_id'];
            $unit_price = isset($input['unit_price']) ? (float)$input['unit_price'] : (float)$currentProduct['unit_price'];
            $min_stock = isset($input['min_stock']) ? (int)$input['min_stock'] : (int)$currentProduct['min_stock'];
            $stock_level = isset($input['stock_level']) ? (int)$input['stock_level'] : (int)$currentProduct['stock_level'];
            $image = isset($input['image']) ? trim($input['image']) : $currentProduct['image'];

            // Valuations check
            if ($unit_price < 0 || $min_stock < 0 || $stock_level < 0) {
                sendResponse(400, [], 'Price, stock level, and safety stock cannot be negative.');
            }

            // SKU conflict check
            if ($sku !== $currentProduct['sku']) {
                $skuCheck = $pdo->prepare("SELECT COUNT(*) FROM products WHERE sku = ? AND id != ?");
                $skuCheck->execute([$sku, $id]);
                if ($skuCheck->fetchColumn() > 0) {
                    sendResponse(400, [], "Another product with SKU '$sku' already exists.");
                }
            }

            $stmt = $pdo->prepare("
                UPDATE products
                SET name = ?, sku = ?, company_id = ?, unit_price = ?, min_stock = ?, stock_level = ?, image = ?
                WHERE id = ?
            ");
            $stmt->execute([$name, $sku, $company_id, $unit_price, $min_stock, $stock_level, $image, $id]);

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Updated product information: $name ($sku)"]);

            sendResponse(200, [], 'Product updated successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error updating product.');
        }
        break;

    case 'DELETE':
        if (empty($_GET['id'])) {
            sendResponse(400, [], 'Missing product ID.');
        }
        $id = (int)$_GET['id'];

        try {
            // Fetch name for log before deletion
            $stmt = $pdo->prepare("SELECT name, sku FROM products WHERE id = ?");
            $stmt->execute([$id]);
            $product = $stmt->fetch();

            if (!$product) {
                sendResponse(404, [], 'Product not found.');
            }

            $stmt = $pdo->prepare("DELETE FROM products WHERE id = ?");
            $stmt->execute([$id]);

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Removed product from catalog: {$product['name']} ({$product['sku']})"]);

            sendResponse(200, [], 'Product deleted successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error deleting product.');
        }
        break;

    default:
        sendResponse(405, [], 'Method not allowed.');
        break;
}
