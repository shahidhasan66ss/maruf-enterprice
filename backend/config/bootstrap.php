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
