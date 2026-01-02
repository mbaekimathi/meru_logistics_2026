# Quick Fix for Next.js EPERM and 404 Errors

## The Problem
- OneDrive is syncing the `.next` directory, causing permission errors
- Static chunks (`main-app.js`) are returning 404 errors
- The `.next` directory is corrupted

## Quick Fix (Run in PowerShell)

**Step 1: Stop Next.js Server**
Press `Ctrl+C` in the terminal where Next.js is running

**Step 2: Run This Command**
```powershell
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics\frontend"
Get-Process | Where-Object {$_.ProcessName -eq "node"} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Remove-Item -Path .next -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path node_modules\.cache -Recurse -Force -ErrorAction SilentlyContinue
```

**Step 3: Restart Server**
```powershell
npm run dev
```

## If Files Are Still Locked

**Option A: Pause OneDrive Sync**
1. Right-click OneDrive icon in system tray
2. Click "Pause syncing" → "2 hours"
3. Then delete `.next` again

**Option B: Use the Fix Script**
```powershell
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics\frontend"
.\fix-nextjs-now.ps1
```

## Prevention
The `.onedriveignore` file should prevent this, but OneDrive might need to be restarted to recognize it.

