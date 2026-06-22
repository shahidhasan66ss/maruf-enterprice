<?php
require_once __DIR__ . '/../config/bootstrap.php';

$pdo = getDBConnection();
if (!$pdo) {
    sendResponse(500, ['connected' => false], 'Database connection failed. Please run setup.php to initialize.');
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || empty($input['username']) || empty($input['password'])) {
        sendResponse(400, [], 'Username and password are required.');
    }

    $username = trim($input['username']);
    $password = $input['password'];

    try {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password_hash'])) {
            // Generate a simple token
            $token = bin2hex(random_bytes(32));
            
            // Save token to db
            $updateStmt = $pdo->prepare("UPDATE users SET token = ? WHERE id = ?");
            $updateStmt->execute([$token, $user['id']]);

            // Log activity
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute([$user['username'], "User logged in successfully."]);

            sendResponse(200, [
                'token' => $token,
                'user' => [
                    'id' => $user['id'],
                    'username' => $user['username']
                ]
            ], 'Login successful.');
        } else {
            // Log failed attempt
            $logStmt = $pdo->prepare("INSERT INTO activities (user_name, action) VALUES (?, ?)");
            $logStmt->execute(['System', "Failed login attempt for username: $username"]);
            
            sendResponse(401, [], 'Invalid username or password.');
        }
    } catch (PDOException $e) {
        sendResponse(500, ['error' => $e->getMessage()], 'Error during authentication.');
    }
} else if ($method === 'DELETE') {
    // Logout route - we get the token from header and clear it
    $headers = apache_request_headers();
    $authHeader = isset($headers['Authorization']) ? $headers['Authorization'] : '';
    
    if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
        $token = $matches[1];
        try {
            $stmt = $pdo->prepare("UPDATE users SET token = NULL WHERE token = ?");
            $stmt->execute([$token]);
            sendResponse(200, [], 'Logged out successfully.');
        } catch (PDOException $e) {
            sendResponse(500, ['error' => $e->getMessage()], 'Error during logout.');
        }
    } else {
        sendResponse(400, [], 'No token provided.');
    }
} else {
    sendResponse(405, [], 'Method not allowed.');
}
