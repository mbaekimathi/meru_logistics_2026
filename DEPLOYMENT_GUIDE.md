# Deployment Guide: Connecting to GitHub and cPanel

## Step 1: Initialize Git and Push to GitHub

### 1.1 Initialize Git Repository
```bash
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics"
git init
```

### 1.2 Create .gitignore file
Create a `.gitignore` file to exclude unnecessary files:
```
# Dependencies
node_modules/
__pycache__/
*.pyc
*.pyo
*.pyd
.Python

# Environment variables
.env
.env.local
.venv
venv/
ENV/

# Build outputs
.next/
dist/
build/
*.egg-info/

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
logs/

# Database
*.db
*.sqlite

# Uploads (optional - you may want to exclude these)
uploads/

# OneDrive
~$*
```

### 1.3 Add files and commit
```bash
git add .
git commit -m "Initial commit: Meru Logistics application"
```

### 1.4 Add GitHub remote and push
```bash
git remote add origin https://github.com/mbaekimathi/meru_logistics_2026.git
git branch -M main
git push -u origin main
```

## Step 2: Connect GitHub to cPanel

### Method 1: Using cPanel Git Version Control (Recommended)

1. **Access Git Version Control in cPanel**
   - Log into your cPanel
   - Find "Git Version Control" in the Software section
   - Click "Create"

2. **Clone Repository**
   - **Repository URL**: `https://github.com/mbaekimathi/meru_logistics_2026.git`
   - **Repository Path**: `/home/yourusername/meru_logistics` (or your preferred path)
   - **Repository Name**: `meru_logistics`
   - Click "Create"

3. **Set up Auto-Deploy (Optional)**
   - Enable "Auto Deploy" if you want automatic updates
   - Set branch to `main`

### Method 2: Using cPanel Python App + Git Pull

1. **Create Python Application in cPanel** (as shown in your screenshot)
   - **Python version**: 3.13.5 (or your preferred version)
   - **Application root**: `meru_logistics` (note: fix the typo from "meru_logisitics")
   - **Application URL**: `kwetudeliveries.co.ke` (or your subdomain)
   - **Application startup file**: `backend/app.py` (adjust based on your actual file structure)
   - **Application Entry point**: `app` (your Flask app instance)

2. **SSH into your server** and navigate to the application root:
   ```bash
   cd ~/meru_logistics
   git clone https://github.com/mbaekimathi/meru_logistics_2026.git .
   ```

3. **Set up Virtual Environment** (if not auto-created by cPanel):
   ```bash
   python3.13 -m venv venv
   source venv/bin/activate
   pip install -r backend/requirements.txt
   ```

## Step 3: Configure Your Application for Production

### 3.1 Update Backend Configuration

Create or update `backend/app.py` to work with cPanel:

```python
from app import create_app
import os

app = create_app()

if __name__ == '__main__':
    # For cPanel deployment
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=False)
```

### 3.2 Set Environment Variables in cPanel

1. Go to **Python App** → **Your App** → **Environment Variables**
2. Add these variables:
   - `FLASK_ENV=production`
   - `DATABASE_URL=your_database_connection_string`
   - `JWT_SECRET_KEY=your_secret_key`
   - `NEXT_PUBLIC_API_URL=https://kwetudeliveries.co.ke` (for frontend)

### 3.3 Update Frontend API URL

Update `frontend/.env.production` or environment variables:
```
NEXT_PUBLIC_API_URL=https://kwetudeliveries.co.ke
```

## Step 4: Deploy Frontend (Next.js)

### Option A: Deploy as Static Site (Recommended for cPanel)

1. **Build the Next.js app**:
   ```bash
   cd frontend
   npm run build
   npm run export  # If you want static export
   ```

2. **Upload to cPanel**:
   - Upload the `frontend/out` or `frontend/.next` folder to `public_html/`
   - Or use a subdomain like `app.kwetudeliveries.co.ke`

### Option B: Deploy as Node.js App (if cPanel supports Node.js)

1. In cPanel, find **Node.js** app
2. Set:
   - **Application root**: `meru_logistics/frontend`
   - **Application URL**: `app.kwetudeliveries.co.ke`
   - **Application startup file**: `server.js` (create if needed)
   - **Node.js version**: Latest LTS

## Step 5: Database Setup

1. **Create MySQL Database in cPanel**:
   - Go to **MySQL Databases**
   - Create database: `meru_logistics_db`
   - Create user and grant privileges
   - Note the connection details

2. **Update Database Connection**:
   - Update `backend/app/config.py` or database connection string
   - Use the cPanel MySQL credentials

3. **Run Database Migrations**:
   ```bash
   cd backend
   python app/models/db_init.py  # Or your migration script
   ```

## Step 6: File Permissions

Set correct permissions via SSH or File Manager:
```bash
chmod 755 ~/meru_logistics
chmod 755 ~/meru_logistics/backend
chmod 755 ~/meru_logistics/frontend
chmod -R 755 ~/meru_logistics/uploads  # For file uploads
```

## Step 7: SSL Certificate

1. Go to **SSL/TLS Status** in cPanel
2. Install Let's Encrypt SSL for your domain
3. Force HTTPS redirect

## Troubleshooting

### Common Issues:

1. **Import Errors**: Make sure all dependencies are in `requirements.txt`
2. **Port Issues**: cPanel Python apps usually use environment variable `PORT`
3. **Path Issues**: Use absolute paths or relative to application root
4. **Database Connection**: Verify MySQL credentials and host (usually `localhost`)

### Useful cPanel Paths:
- Application root: `~/meru_logistics` or `/home/username/meru_logistics`
- Logs: Check cPanel **Errors** section or `~/logs/`
- Python virtual env: Usually auto-created in application root

## Quick Reference Commands

```bash
# SSH into server
ssh username@kwetudeliveries.co.ke

# Navigate to app
cd ~/meru_logistics

# Pull latest changes
git pull origin main

# Activate virtual environment
source venv/bin/activate

# Install/update dependencies
pip install -r backend/requirements.txt

# Restart Python app (via cPanel or)
touch backend/app.py  # Triggers reload in some setups
```

## Notes

- Make sure your `requirements.txt` includes all dependencies
- Test locally before deploying
- Keep `.env` files out of git (use `.gitignore`)
- Set up proper error logging for production
- Consider using a process manager like PM2 for Node.js apps

