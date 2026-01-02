# Fix Next.js Build Errors Script
# This script stops Node processes, clears the .next directory, and prepares for a clean rebuild

Write-Host "=== Fixing Next.js Build Errors ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Stop Node.js processes (be careful - this stops ALL node processes)
Write-Host "Step 1: Stopping Node.js processes..." -ForegroundColor Yellow
$nodeProcesses = Get-Process -Name node -ErrorAction SilentlyContinue
if ($nodeProcesses) {
    Write-Host "Found $($nodeProcesses.Count) Node.js process(es). Stopping..." -ForegroundColor Yellow
    Stop-Process -Name node -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "Node.js processes stopped." -ForegroundColor Green
} else {
    Write-Host "No Node.js processes found." -ForegroundColor Green
}

# Step 2: Navigate to frontend directory
$frontendPath = Join-Path $PSScriptRoot "."
if (-not (Test-Path $frontendPath)) {
    Write-Host "Error: Frontend directory not found at $frontendPath" -ForegroundColor Red
    exit 1
}

Set-Location $frontendPath
Write-Host "Current directory: $(Get-Location)" -ForegroundColor Cyan

# Step 3: Delete .next directory
Write-Host ""
Write-Host "Step 2: Deleting .next directory..." -ForegroundColor Yellow
if (Test-Path ".next") {
    try {
        Remove-Item -Path ".next" -Recurse -Force -ErrorAction Stop
        Write-Host ".next directory deleted successfully." -ForegroundColor Green
    } catch {
        Write-Host "Warning: Could not delete .next directory: $_" -ForegroundColor Red
        Write-Host "You may need to:" -ForegroundColor Yellow
        Write-Host "  1. Close all file explorers and editors" -ForegroundColor Yellow
        Write-Host "  2. Pause OneDrive sync temporarily" -ForegroundColor Yellow
        Write-Host "  3. Manually delete the .next folder" -ForegroundColor Yellow
    }
} else {
    Write-Host ".next directory does not exist (that's fine)." -ForegroundColor Green
}

# Step 4: Clear Next.js cache
Write-Host ""
Write-Host "Step 3: Clearing Next.js cache..." -ForegroundColor Yellow
if (Test-Path "node_modules\.cache") {
    try {
        Remove-Item -Path "node_modules\.cache" -Recurse -Force -ErrorAction Stop
        Write-Host "Next.js cache cleared." -ForegroundColor Green
    } catch {
        Write-Host "Warning: Could not clear cache: $_" -ForegroundColor Yellow
    }
} else {
    Write-Host "No cache directory found." -ForegroundColor Green
}

# Step 5: Summary
Write-Host ""
Write-Host "=== Fix Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Make sure OneDrive is not syncing the .next folder" -ForegroundColor White
Write-Host "  2. Run: npm run dev" -ForegroundColor White
Write-Host "  3. The .next directory will be automatically regenerated" -ForegroundColor White
Write-Host ""

