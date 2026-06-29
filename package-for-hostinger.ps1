# ================================================================
# Adiba Enterprise — Hostinger Deployment Packager
# Run this script from the project root directory
# It creates two ZIP files ready to upload to Hostinger
# ================================================================

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
$dist = Join-Path $projectRoot "dist"
$backend = Join-Path $projectRoot "backend"
$output = Join-Path $projectRoot "hostinger-deploy"

# Clean and recreate output folder
if (Test-Path $output) { Remove-Item $output -Recurse -Force }
New-Item -ItemType Directory -Path $output | Out-Null

Write-Host ''
Write-Host '==================================================' -ForegroundColor Cyan
Write-Host '  Adiba Enterprise — Deployment Package Builder' -ForegroundColor Cyan
Write-Host '==================================================' -ForegroundColor Cyan
Write-Host ''

# ---- Package 1: Frontend (public_html contents) ----
Write-Host 'Packaging frontend (dist/)...' -ForegroundColor Yellow

$frontendZip = Join-Path $output "UPLOAD_TO_public_html.zip"
Compress-Archive -Path "$dist\*" -DestinationPath $frontendZip -Force

Write-Host '  Created: UPLOAD_TO_public_html.zip' -ForegroundColor Green

# ---- Package 2: Backend (api-backend folder) ----
Write-Host 'Packaging backend (backend/)...' -ForegroundColor Yellow

$backendZip = Join-Path $output "UPLOAD_TO_api-backend.zip"
Compress-Archive -Path "$backend\*" -DestinationPath $backendZip -Force

Write-Host '  Created: UPLOAD_TO_api-backend.zip' -ForegroundColor Green

# ---- Print instructions ----
Write-Host ''
Write-Host '==================================================' -ForegroundColor Cyan
Write-Host '  Files ready in: hostinger-deploy' -ForegroundColor Cyan
Write-Host '==================================================' -ForegroundColor Cyan
Write-Host ''
Write-Host 'UPLOAD INSTRUCTIONS:' -ForegroundColor White
Write-Host ''
Write-Host 'Step 1:' -ForegroundColor Yellow
Write-Host '  Upload UPLOAD_TO_public_html.zip to Hostinger File Manager'
Write-Host '  Extract it INSIDE public_html/'
Write-Host ''
Write-Host 'Step 2:' -ForegroundColor Yellow
Write-Host '  Create folder: public_html/api-backend/'
Write-Host '  Upload UPLOAD_TO_api-backend.zip into that folder'
Write-Host '  Extract it there'
Write-Host ''
Write-Host 'Step 3:' -ForegroundColor Yellow
Write-Host '  Edit public_html/api-backend/config/db.php'
Write-Host '  with your Hostinger MySQL credentials'
Write-Host ''
Write-Host 'Step 4:' -ForegroundColor Yellow
Write-Host '  Visit: https://yourdomain.com/api-backend/setup.php?key=adiba_setup_2025_xK9p!qZ#wL'
Write-Host '  (replace yourdomain.com with your real domain)'
Write-Host ''
Write-Host 'Step 5:' -ForegroundColor Yellow
Write-Host '  Login at https://yourdomain.com'
Write-Host '  Username: admin | Password: password'
Write-Host '  Change password immediately in Settings!'
Write-Host ''
Write-Host 'Done - Deployment packages are ready' -ForegroundColor Green
