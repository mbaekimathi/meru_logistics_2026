# XAMPP Setup Guide for Meru Logistics

## Prerequisites
- XAMPP installed and running
- MySQL service started in XAMPP Control Panel
- Python 3.x installed

## Step 1: Start XAMPP Services

1. Open **XAMPP Control Panel**
2. Start **Apache** (if needed for phpMyAdmin)
3. Start **MySQL** (required for database)

## Step 2: Create Database

1. Open **phpMyAdmin** (usually at `http://localhost/phpmyadmin`)
2. Click on **"New"** to create a new database
3. Database name: `meru_logistics`
4. Collation: `utf8mb4_unicode_ci`
5. Click **"Create"**

**OR** use the SQL file:
- Open phpMyAdmin
- Click on **"SQL"** tab (without selecting any database)
- Copy and paste the entire contents of `backend/CREATE_DATABASE.sql`
- Click **"Go"** - this will create the database and all tables automatically

## Step 3: Import Database Schema (if not using CREATE_DATABASE.sql)

1. In phpMyAdmin, select the `meru_logistics` database
2. Click on the **"SQL"** tab
3. Copy and paste the contents of `backend/database_schema.sql`
4. Click **"Go"** to execute

Or use command line:
```bash
# Windows (in XAMPP MySQL bin directory)
mysql -u root -p meru_logistics < database_schema.sql
```

## Step 4: Configure Environment

1. Copy `backend/.env.example` to `backend/.env`
2. Update the database settings if needed:
   ```
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=          # Leave empty if no password set in XAMPP
   DB_NAME=meru_logistics
   ENVIRONMENT=local
   ```

## Step 5: Verify Database Connection

Run the test script:
```bash
cd backend
python test_routes.py
```

You should see routes registered without database errors.

## Step 6: Start the Application

```bash
# From project root
python backend/app.py
```

Or start separately:
```bash
# Terminal 1 - Flask
cd backend
python start_server.py

# Terminal 2 - Next.js
cd frontend
npm run dev
```

## Common Issues

### Port 5000 Already in Use
If you get "Address already in use" error:
- XAMPP might be using port 5000
- Check: `netstat -ano | findstr :5000`
- Change Flask port in `backend/app.py` (line 35) to another port like 5001

### MySQL Connection Error
- Make sure MySQL is running in XAMPP Control Panel
- Check if MySQL port is 3306 (default)
- Verify database name matches in `.env` file
- Check if MySQL has a password set (update `.env` if needed)

### Database Table Not Found
- Make sure you've imported `database_schema.sql`
- Verify database name is correct
- Check if tables exist in phpMyAdmin

## Testing

Once everything is running:
- Flask API: `http://localhost:5000/api/v1/health`
- Next.js Frontend: `http://localhost:3000`
- Employee Login: `http://localhost:3000/auth/employee/login`

