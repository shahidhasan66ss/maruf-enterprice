<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed.');
}

$method = $_SERVER['REQUEST_METHOD'];

global $authUser;
$isAdmin = isset($authUser) && (strtolower($authUser['username']) === 'admin' || $authUser['id'] == 1);

if (!$isAdmin) {
    sendResponse(403, [], 'Forbidden - Only admin can manage users.');
}

switch ($method) {
    case 'GET':
        try {
            $stmt = $pdo->query("SELECT id, username, created_at FROM users ORDER BY created_at DESC");
            $users = $stmt->fetchAll();
            sendResponse(200, $users, 'Users fetched successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error fetching users.');
        }
        break;

    case 'POST':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['username']) || empty($input['password'])) {
            sendResponse(400, [], 'Username and password are required.');
        }

        $username = trim($input['username']);
        $password = $input['password'];

        try {
            // Check if username already exists
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE username = ?");
            $stmt->execute([$username]);
            if ($stmt->fetchColumn() > 0) {
                sendResponse(400, [], "User with username '$username' already exists.");
            }

            $hash = password_hash($password, PASSWORD_BCRYPT);
            
            $stmt = $pdo->prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)");
            $stmt->execute([$username, $hash]);
            $userId = $pdo->lastInsertId();

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Created new user account: $username"]);

            sendResponse(201, [
                'id' => $userId,
                'username' => $username
            ], 'User created successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error creating user.');
        }
        break;

    case 'DELETE':
        if (empty($_GET['id'])) {
            sendResponse(400, [], 'Missing user ID.');
        }
        $id = (int)$_GET['id'];

        try {
            // Prevent deleting the primary admin account if it's ID 1 or username admin
            $checkStmt = $pdo->prepare("SELECT username FROM users WHERE id = ?");
            $checkStmt->execute([$id]);
            $user = $checkStmt->fetch();

            if (!$user) {
                sendResponse(404, [], 'User not found.');
            }

            if (strtolower($user['username']) === 'admin' || $id === 1) {
                sendResponse(403, [], 'Cannot delete the primary admin account.');
            }

            $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
            $stmt->execute([$id]);

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Deleted user account: {$user['username']}"]);

            sendResponse(200, [], 'User deleted successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error deleting user.');
        }
        break;

    case 'PUT':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['id']) || empty($input['username'])) {
            sendResponse(400, [], 'User ID and username are required.');
        }

        $id = (int)$input['id'];
        $username = trim($input['username']);
        $password = isset($input['password']) && $input['password'] !== '' ? $input['password'] : null;

        try {
            // Check if username already exists for a different user
            $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
            $stmt->execute([$username, $id]);
            if ($stmt->fetch()) {
                sendResponse(400, [], "Username '$username' is already taken.");
            }

            // Verify target user exists
            $checkStmt = $pdo->prepare("SELECT username FROM users WHERE id = ?");
            $checkStmt->execute([$id]);
            $user = $checkStmt->fetch();

            if (!$user) {
                sendResponse(404, [], 'User not found.');
            }

            if ($password) {
                // Update username and password, and invalidate token
                $hash = password_hash($password, PASSWORD_BCRYPT);
                $updateStmt = $pdo->prepare("UPDATE users SET username = ?, password_hash = ?, token = NULL WHERE id = ?");
                $updateStmt->execute([$username, $hash, $id]);
            } else {
                // Update username only
                $updateStmt = $pdo->prepare("UPDATE users SET username = ? WHERE id = ?");
                $updateStmt->execute([$username, $id]);
            }

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Updated user account: " . ($user['username'] !== $username ? "{$user['username']} -> $username" : $username)]);

            sendResponse(200, [], 'User updated successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error updating user.');
        }
        break;

    default:
        sendResponse(405, [], 'Method not allowed.');
        break;
}
