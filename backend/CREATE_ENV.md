# Create .env File

## Quick Steps:

1. **Create a new file** named `.env` in the `backend/` folder

2. **Copy and paste** the following content:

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

3. **Save the file** as `.env` (make sure it's exactly `.env` not `.env.txt`)

4. **Important**: If your XAMPP MySQL has a password, add it to `DB_PASSWORD=yourpassword`

5. **Test again**:
   ```bash
   cd backend
   python test_db_connection.py
   ```

You should now see it connecting to `meru_logistics` database.

