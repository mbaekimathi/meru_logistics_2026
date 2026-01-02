# Remove modern_school Database Reference

## Issue
The application is still connecting to `modern_school` database instead of `meru_logistics`.

## Solution

### Step 1: Create/Update `.env` file

Create a file named `.env` in the `backend/` folder with this content:

```env
ENVIRONMENT=local
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=meru_logistics

JWT_SECRET_KEY=meru-logistics-secret-key-change-in-production
JWT_ACCESS_TOKEN_EXPIRES=3600
JWT_REFRESH_TOKEN_EXPIRES=86400

SECRET_KEY=meru-logistics-secret-key-change-in-production
FLASK_ENV=development
FLASK_DEBUG=True

# IMPORTANT: Replace with your own Google OAuth credentials
# Get them from: https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=your-google-client-id-here
GOOGLE_CLIENT_SECRET=your-google-client-secret-here
```

**Important**: Make sure `DB_NAME=meru_logistics` (not `modern_school`)

### Step 2: Verify Configuration

After creating the `.env` file, test the connection:

```bash
cd backend
python test_db_connection.py
```

You should now see:
- `Database: meru_logistics` (not `modern_school`)

### Step 3: Create meru_logistics Database

If the database doesn't exist yet:

1. Open phpMyAdmin: `http://localhost/phpmyadmin`
2. Click the "SQL" tab (no database selected)
3. Copy and paste the contents of `backend/CREATE_DATABASE.sql`
4. Click "Go"

This will create the `meru_logistics` database and all required tables.

### Step 4: Start the Application

The database initialization will automatically:
- Create `meru_logistics` database if it doesn't exist
- Create all required tables
- Update any schema changes

```bash
cd backend
python start_server.py
```

## Notes

- The `.env` file overrides the default configuration
- If `.env` doesn't exist, it uses defaults from `config.py` (which is set to `meru_logistics`)
- Make sure there's no `.env` file with `DB_NAME=modern_school`

