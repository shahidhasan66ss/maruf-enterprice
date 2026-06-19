<?php
// Don't set Content-Type to application/json for the request, only for response
require_once __DIR__ . '/../config/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    sendResponse(405, [], 'Only POST method allowed.');
}

if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    sendResponse(400, [], 'No image file uploaded or upload error occurred.');
}

$file = $_FILES['image'];
$maxSize = 5 * 1024 * 1024; // 5MB

if ($file['size'] > $maxSize) {
    sendResponse(400, [], 'Image file size exceeds 5MB limit.');
}

$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

if (function_exists('finfo_open')) {
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
} else {
    // Fallback if fileinfo extension is not enabled
    $mimeType = $file['type'];
}

if (!in_array($mimeType, $allowedTypes)) {
    sendResponse(400, [], 'Invalid file type. Allowed: JPG, PNG, GIF, WebP.');
}

$ext = pathinfo($file['name'], PATHINFO_EXTENSION);
$filename = 'product_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . strtolower($ext);
$uploadDir = __DIR__ . '/../uploads/';

if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$destination = $uploadDir . $filename;

if (!move_uploaded_file($file['tmp_name'], $destination)) {
    sendResponse(500, [], 'Failed to save uploaded image.');
}

sendResponse(201, [
    'image_path' => 'uploads/' . $filename,
    'filename' => $filename
], 'Image uploaded successfully.');
