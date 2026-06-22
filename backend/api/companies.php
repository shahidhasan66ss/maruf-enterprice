<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed.');
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        try {
            $stmt = $pdo->query("SELECT * FROM companies ORDER BY name ASC");
            $companies = $stmt->fetchAll();
            sendResponse(200, $companies, 'Companies fetched successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error fetching companies.');
        }
        break;

    case 'POST':
        $rawInput = file_get_contents('php://input');
        $input = json_decode($rawInput, true);
        $imagePrefix = isset($input['image']) ? substr($input['image'], 0, 100) : 'null';
        file_put_contents(__DIR__ . '/error_log.txt', date('[Y-m-d H:i:s] ') . 'Image prefix: ' . $imagePrefix . "\n", FILE_APPEND);
        if (!$input || empty(trim($input['name']))) {
            sendResponse(400, [], 'Company name is required.');
        }

        $name = trim($input['name']);
        $image = isset($input['image']) ? $input['image'] : null;

        try {
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM companies WHERE name = ?");
            $stmt->execute([$name]);
            if ($stmt->fetchColumn() > 0) {
                sendResponse(400, [], "Company '$name' already exists.");
            }

            $stmt = $pdo->prepare("INSERT INTO companies (name, image) VALUES (?, ?)");
            $stmt->execute([$name, $image]);
            $companyId = $pdo->lastInsertId();

            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Added new dealership company: $name"]);

            sendResponse(201, ['id' => $companyId, 'name' => $name, 'image' => $image], 'Company added successfully.');
        } catch (PDOException $e) {
            file_put_contents(__DIR__ . '/error_log.txt', date('[Y-m-d H:i:s] ') . 'Add Company Error: ' . $e->getMessage() . "\n", FILE_APPEND);
            sendResponse(500, ['error' => $e->getMessage()], 'Error adding company.');
        }
        break;

    case 'PUT':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['id']) || empty(trim($input['name']))) {
            sendResponse(400, [], 'Company ID and name are required.');
        }

        $id = (int)$input['id'];
        $name = trim($input['name']);
        $image = isset($input['image']) ? $input['image'] : null;

        try {
            $checkStmt = $pdo->prepare("SELECT name FROM companies WHERE id = ?");
            $checkStmt->execute([$id]);
            $current = $checkStmt->fetch();

            if (!$current) {
                sendResponse(404, [], 'Company not found.');
            }

            if ($name !== $current['name']) {
                $nameCheck = $pdo->prepare("SELECT COUNT(*) FROM companies WHERE name = ? AND id != ?");
                $nameCheck->execute([$name, $id]);
                if ($nameCheck->fetchColumn() > 0) {
                    sendResponse(400, [], "Another company with name '$name' already exists.");
                }
            }

            $stmt = $pdo->prepare("UPDATE companies SET name = ?, image = ? WHERE id = ?");
            $stmt->execute([$name, $image, $id]);

            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Updated company name: $name"]);

            sendResponse(200, [], 'Company updated successfully.');
        } catch (PDOException $e) {
            file_put_contents(__DIR__ . '/error_log.txt', date('[Y-m-d H:i:s] ') . 'Update Company Error: ' . $e->getMessage() . "\n", FILE_APPEND);
            sendResponse(500, ['error' => $e->getMessage()], 'Error updating company.');
        }
        break;

    case 'DELETE':
        if (empty($_GET['id'])) {
            sendResponse(400, [], 'Missing company ID.');
        }
        $id = (int)$_GET['id'];

        try {
            $stmt = $pdo->prepare("SELECT name FROM companies WHERE id = ?");
            $stmt->execute([$id]);
            $company = $stmt->fetch();

            if (!$company) {
                sendResponse(404, [], 'Company not found.');
            }

            $stmt = $pdo->prepare("DELETE FROM companies WHERE id = ?");
            $stmt->execute([$id]);

            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Removed dealership company: {$company['name']}"]);

            sendResponse(200, [], 'Company deleted successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error deleting company.');
        }
        break;

    default:
        sendResponse(405, [], 'Method not allowed.');
        break;
}
