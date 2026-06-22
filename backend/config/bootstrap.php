<?php
// Set CORS headers to allow React local dev server requests
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include db configuration
require_once __DIR__ . '/db.php';

/**
 * Sends a structured JSON response and terminates execution.
 * 
 * @param int $status HTTP status code
 * @param array|object $data Payload data
 * @param string $message Status message
 */
function sendResponse($status, $data = [], $message = '') {
    http_response_code($status);
    echo json_encode([
        'status' => ($status >= 200 && $status < 300) ? 'success' : 'error',
        'message' => $message,
        'data' => $data
    ], JSON_PRETTY_PRINT);
    exit();
}

// Authentication check
$scriptName = basename($_SERVER['SCRIPT_NAME']);
$allowedScripts = ['auth.php', 'setup.php'];

if (!in_array($scriptName, $allowedScripts)) {
    $headers = null;
    if (isset($_SERVER['Authorization'])) {
        $headers = trim($_SERVER["Authorization"]);
    } else if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $headers = trim($_SERVER["HTTP_AUTHORIZATION"]);
    } elseif (function_exists('apache_request_headers')) {
        $requestHeaders = apache_request_headers();
        $requestHeaders = array_combine(array_map('ucwords', array_keys($requestHeaders)), array_values($requestHeaders));
        if (isset($requestHeaders['Authorization'])) {
            $headers = trim($requestHeaders['Authorization']);
        }
    }
    
    if (!empty($headers) && preg_match('/Bearer\s(\S+)/', $headers, $matches)) {
        $token = $matches[1];
        $pdo = getDBConnection();
        if ($pdo) {
            try {
                $stmt = $pdo->prepare("SELECT id, username FROM users WHERE token = ?");
                $stmt->execute([$token]);
                global $authUser;
                $authUser = $stmt->fetch();
                if (!$authUser) {
                    sendResponse(401, [], 'Unauthorized - Invalid Token');
                }
            } catch(PDOException $e) {
                // Ignore, let it pass if tables don't exist yet (setup pending)
            }
        }
    } else {
        // If it's a test connection to stats.php without a token, we could return 401. 
        // The frontend will handle 401 gracefully.
        sendResponse(401, [], 'Unauthorized - Missing Token');
    }
}

