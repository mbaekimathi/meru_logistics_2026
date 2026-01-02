# Troubleshooting Guide

## Flask Backend 404 Errors

If you're seeing a 404 error when accessing Flask API endpoints, follow these steps:

### 1. Verify Flask Server is Running

Check if the Flask server is actually running:

```bash
# In the backend directory
python check_server.py
```

Or manually test:
```bash
curl http://localhost:5000/api/v1/health
```

### 2. Start the Backend Server

If the server is not running, start it:

```bash
# From the project root
python backend/app.py
```

You should see:
```
==================================================
Starting Meru Logistics Development Servers
==================================================
Backend (Flask): http://localhost:5000
Frontend (Next.js): http://localhost:3000
==================================================
[OK] Auth blueprint registered successfully
[OK] Employee auth blueprint registered successfully
  Route: /api/v1/auth/employee/test [GET, HEAD, OPTIONS]
  Route: /api/v1/auth/employee/login [POST, OPTIONS]
  Route: /api/v1/auth/employee/signup [POST, OPTIONS]
```

### 3. Verify Routes are Registered

Run the route checker:

```bash
cd backend
python test_routes.py
```

### 4. Test Endpoints Directly

Once the server is running, test these URLs in your browser:

- Health: `http://localhost:5000/api/v1/health`
- Employee Test: `http://localhost:5000/api/v1/auth/employee/test`
- Auth Test: `http://localhost:5000/api/v1/auth/test`

All should return JSON responses, not HTML 404 pages.

### 5. Common Issues

**Issue: Next.js showing 404 instead of Flask**
- **Cause**: Flask server is not running
- **Solution**: Start Flask with `python backend/app.py`

**Issue: Port 5000 already in use**
- **Cause**: Another application is using port 5000
- **Solution**: 
  - Find and stop the other application
  - Or change Flask port in `backend/app.py` (line 22)

**Issue: Routes not registered**
- **Cause**: Import errors in blueprints
- **Solution**: Check console output for error messages when starting the server

### 6. Browser Console Errors

The Chrome extension errors you see are harmless and can be ignored:
- `Denying load of <URL>. Resources must be listed in web_accessible_resources`
- `chrome-extension://invalid/` errors

These are from browser extensions and don't affect your application.

