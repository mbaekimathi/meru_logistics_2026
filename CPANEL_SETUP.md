# cPanel Deployment Instructions for Meru Logistics

## Quick Setup Steps

### Step 1: Push Code to GitHub

Run these commands in your project directory:

```bash
# Navigate to project root
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics"

# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Meru Logistics application"

# Add GitHub remote
git remote add origin https://github.com/mbaekimathi/meru_logistics_2026.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### Step 2: cPanel Python Application Setup

Based on your screenshot, here are the **exact settings** for cPanel:

#### In the "CREATE APPLICATION" form:

1. **Python version**: `3.13.5` (or available version like 3.11, 3.12)
2. **Application root**: `meru_logistics` (fix the typo - it should be "meru_logistics" not "meru_logisitics")
3. **Application URL**: `kwetudeliveries.co.ke` (or use a subdomain like `api.kwetudeliveries.co.ke`)
4. **Application startup file**: `app.py`
5. **Application Entry point**: `app` (this is the WSGI entry point)

### Step 3: Connect GitHub to cPanel

#### Option A: Using Git Version Control (Easiest)

1. In cPanel, go to **Git Version Control**
2. Click **Create**
3. Fill in:
   - **Repository URL**: `https://github.com/mbaekimathi/meru_logistics_2026.git`
   - **Repository Path**: `/home/yourusername/meru_logistics`
   - **Repository Name**: `meru_logistics`
4. Click **Create**
5. After cloning, click **Manage** → **Pull or Deploy** → **Update from Remote**

#### Option B: Manual Setup via SSH

1. SSH into your server:
   ```bash
   ssh username@kwetudeliveries.co.ke
   ```

2. Navigate to your application root:
   ```bash
   cd ~/meru_logistics
   ```

3. Clone the repository:
   ```bash
   git clone https://github.com/mbaekimathi/meru_logistics_2026.git .
   ```

### Step 4: Update app.py for Production

**IMPORTANT**: Your current `app.py` is for development. For cPanel, you need a simpler version.

**Option 1**: Replace `backend/app.py` with the production version:
```bash
# In cPanel File Manager or via SSH
cd ~/meru_logistics/backend
# Backup current app.py
cp app.py app.py.development
# Use the production version
cp app.py.production app.py
```

**Option 2**: Create a new `app.py` in the backend directory with this content:
```python
from app import create_app
from app.config import Config

app = create_app(Config)

# For cPanel WSGI, the entry point is 'app'
# cPanel handles port and host automatically
```

### Step 5: Install Dependencies

1. In cPanel Python App, go to your application
2. Click **Run Setup Script** or use SSH:
   ```bash
   cd ~/meru_logistics/backend
   source venv/bin/activate  # Activate virtual environment
   pip install -r requirements.txt
   ```

### Step 6: Set Environment Variables

In cPanel Python App → Your App → **Environment Variables**, add:

```
FLASK_ENV=production
DATABASE_HOST=localhost
DATABASE_USER=your_db_user
DATABASE_PASSWORD=your_db_password
DATABASE_NAME=meru_logistics_db
JWT_SECRET_KEY=your_very_long_random_secret_key_here
```

### Step 7: Database Setup

1. **Create MySQL Database in cPanel**:
   - Go to **MySQL Databases**
   - Create database: `meru_logistics_db`
   - Create user: `meru_user`
   - Grant all privileges
   - Note the connection details

2. **Update Database Config**:
   - Edit `backend/app/config.py` or set environment variables
   - Use the MySQL credentials from cPanel

3. **Initialize Database**:
   ```bash
   cd ~/meru_logistics/backend
   source venv/bin/activate
   python app/models/db_init.py
   ```

### Step 8: File Permissions

Set correct permissions:
```bash
chmod 755 ~/meru_logistics
chmod 755 ~/meru_logistics/backend
chmod -R 755 ~/meru_logistics/uploads
```

### Step 9: Frontend Deployment

#### Option A: Deploy as Static Site (Recommended)

1. **Build Next.js app locally**:
   ```bash
   cd frontend
   npm run build
   ```

2. **Upload to cPanel**:
   - Use File Manager or FTP
   - Upload `frontend/.next` folder to `public_html/` or a subdomain
   - Or use `frontend/out` if using static export

#### Option B: Deploy as Node.js App (if available)

1. In cPanel, find **Node.js** app
2. Create new app:
   - **Application root**: `meru_logistics/frontend`
   - **Application URL**: `app.kwetudeliveries.co.ke`
   - **Application startup file**: `server.js`
   - **Node.js version**: Latest LTS

3. Update `frontend/.env.production`:
   ```
   NEXT_PUBLIC_API_URL=https://kwetudeliveries.co.ke
   ```

### Step 10: SSL Certificate

1. Go to **SSL/TLS Status** in cPanel
2. Install Let's Encrypt SSL for your domain
3. Force HTTPS redirect

## Troubleshooting

### Common Issues:

1. **"Module not found" errors**:
   - Make sure all dependencies are installed: `pip install -r requirements.txt`
   - Check virtual environment is activated

2. **Database connection errors**:
   - Verify MySQL credentials in environment variables
   - Check database exists and user has permissions
   - MySQL host is usually `localhost` in cPanel

3. **Port errors**:
   - cPanel Python apps use environment variable `PORT`
   - Don't hardcode port numbers

4. **File upload errors**:
   - Check `uploads/` directory permissions: `chmod -R 755 uploads/`
   - Verify directory exists

5. **Import errors**:
   - Make sure you're in the correct directory
   - Check Python path includes your app directory

### Useful Commands:

```bash
# SSH into server
ssh username@kwetudeliveries.co.ke

# Navigate to app
cd ~/meru_logistics

# Pull latest changes
git pull origin main

# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Check Python version
python --version

# View logs
tail -f ~/logs/error_log
```

## Important Notes

- ✅ Your **Application Entry point** should be `app` (the Flask app instance)
- ✅ **Application startup file** should be `app.py` in the backend directory
- ✅ Make sure `app.py` creates the Flask app instance named `app`
- ✅ Fix the typo: use `meru_logistics` not `meru_logisitics`
- ✅ Keep `.env` files out of git (already in `.gitignore`)
- ✅ Test locally before deploying
- ✅ Use production environment variables, not development

## Next Steps After Deployment

1. Test API endpoints: `https://kwetudeliveries.co.ke/api/v1/health`
2. Test database connections
3. Test file uploads
4. Set up monitoring/logging
5. Configure backups
6. Set up CI/CD for automatic deployments (optional)

