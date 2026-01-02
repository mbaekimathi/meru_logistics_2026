# Fix Next.js EPERM and 404 errors
Write-Host "Stopping Next.js processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -eq "node"} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host "Deleting .next directory..." -ForegroundColor Yellow
if (Test-Path ".next") {
    Remove-Item -Recurse -Force ".next" -ErrorAction SilentlyContinue
    Write-Host "✓ .next directory deleted" -ForegroundColor Green
} else {
    Write-Host "✓ .next directory does not exist" -ForegroundColor Green
}

Write-Host "Clearing node_modules/.cache..." -ForegroundColor Yellow
if (Test-Path "node_modules/.cache") {
    Remove-Item -Recurse -Force "node_modules/.cache" -ErrorAction SilentlyContinue
    Write-Host "✓ Cache cleared" -ForegroundColor Green
}

Write-Host "`n✓ Cleanup complete! Now restart the dev server with: npm run dev" -ForegroundColor Green

