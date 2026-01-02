# Fix Next.js Build Errors

## Problem
The `.next` directory is corrupted or locked by OneDrive, causing Next.js to fail.

## Solution Steps

### Step 1: Stop All Running Servers
1. Stop the Next.js dev server (Ctrl+C in the terminal)
2. Stop the Flask backend if running
3. Close any file explorers or editors that might have the `.next` folder open

### Step 2: Delete .next Directory
Run this command in PowerShell (as Administrator if needed):

```powershell
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics\frontend"
Stop-Process -Name node -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Remove-Item -Path .next -Recurse -Force -ErrorAction SilentlyContinue
```

### Step 3: Clear Next.js Cache
```powershell
Remove-Item -Path node_modules\.cache -Recurse -Force -ErrorAction SilentlyContinue
```

### Step 4: Rebuild
```powershell
npm run dev
```

## Alternative: If Files Are Still Locked

If the files are still locked by OneDrive:

1. **Pause OneDrive Sync Temporarily:**
   - Right-click OneDrive icon in system tray
   - Click "Pause syncing" → "2 hours"
   - Then try deleting `.next` again

2. **Or Exclude .next from OneDrive:**
   - Right-click the `frontend` folder
   - Select "OneDrive" → "Free up space"
   - Or add `.next` to OneDrive exclusion list

3. **Or Move Project Outside OneDrive:**
   - Move the entire project to `C:\Projects\meru logistics`
   - This is the best solution for development

## After Fixing

Once `.next` is deleted, restart the dev server:
```powershell
npm run dev
```

The `.next` directory will be automatically regenerated.

