# Quick XAMPP Setup Guide

## Setup Instructions

1. **Create new database in phpMyAdmin:**
   - Open: `http://localhost/phpmyadmin`
   - Click "New" → Database name: `meru_logistics` → Create

2. **Import schema:**
   - Select `meru_logistics` database
   - Go to SQL tab
   - Copy/paste contents of `backend/database_schema.sql`
   - Click "Go"

3. **Create `.env` file in `backend/` folder:**
   ```
   ENVIRONMENT=local
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=meru_logistics
   ```

## Test Connection

After setup, test with:
```bash
cd backend
python test_db_connection.py
```

You should see:
- ✅ Database connection successful
- ✅ All required tables exist

## Start the Application

```bash
# From project root
python backend/app.py
```

Or separately:
```bash
# Terminal 1 - Flask
cd backend
python start_server.py

# Terminal 2 - Next.js  
cd frontend
npm run dev
```

