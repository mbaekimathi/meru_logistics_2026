"""Check and fix database configuration to ensure meru_logistics is used"""
import os
import sys

def check_env_file():
    """Check if .env file exists and has correct database name"""
    env_path = os.path.join(os.path.dirname(__file__), '.env')
    
    print("=" * 60)
    print("Database Configuration Checker")
    print("=" * 60)
    
    if not os.path.exists(env_path):
        print("[INFO] .env file does not exist")
        print("[ACTION] Creating .env file with correct configuration...")
        create_env_file(env_path)
        return True
    
    print(f"[INFO] Found .env file at: {env_path}")
    
    # Read and check .env file
    with open(env_path, 'r') as f:
        content = f.read()
        lines = content.split('\n')
    
    has_wrong_db = False
    updated_lines = []
    
    for line in lines:
        stripped = line.strip()
        # Check if line has DB_NAME
        if stripped.startswith('DB_NAME='):
            db_value = stripped.split('=', 1)[1].strip()
            if db_value == 'modern_school':
                print(f"[ERROR] Found wrong database name: {db_value}")
                print("[ACTION] Updating to meru_logistics...")
                updated_lines.append("DB_NAME=meru_logistics")
                has_wrong_db = True
            elif db_value == 'meru_delveries':
                print(f"[ERROR] Found wrong database name: {db_value}")
                print("[ACTION] Updating to meru_logistics...")
                updated_lines.append("DB_NAME=meru_logistics")
                has_wrong_db = True
            elif db_value == 'meru_logistics':
                print(f"[OK] Database name is correct: {db_value}")
                updated_lines.append(line)
            else:
                print(f"[WARNING] Unknown database name: {db_value}")
                print("[ACTION] Updating to meru_logistics...")
                updated_lines.append("DB_NAME=meru_logistics")
                has_wrong_db = True
        else:
            updated_lines.append(line)
    
    if has_wrong_db:
        # Backup original file
        backup_path = env_path + '.backup'
        with open(backup_path, 'w') as f:
            f.write(content)
        print(f"[INFO] Original .env backed up to: {backup_path}")
        
        # Write updated content
        with open(env_path, 'w') as f:
            f.write('\n'.join(updated_lines))
        print("[OK] .env file updated successfully!")
        return True
    
    print("[OK] .env file is correctly configured")
    return False

def create_env_file(env_path):
    """Create a new .env file with correct configuration"""
    env_content = """# Environment Configuration for Meru Logistics
ENVIRONMENT=local

# XAMPP MySQL Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=meru_logistics

# JWT Configuration
JWT_SECRET_KEY=meru-logistics-secret-key-change-in-production
JWT_ACCESS_TOKEN_EXPIRES=3600
JWT_REFRESH_TOKEN_EXPIRES=86400

# Flask Configuration
SECRET_KEY=meru-logistics-secret-key-change-in-production
FLASK_ENV=development
FLASK_DEBUG=True

# Redis Configuration (optional - not required for basic setup)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0

# Google OAuth Configuration
# IMPORTANT: Replace with your own Google OAuth credentials
# Get them from: https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=your-google-client-id-here
GOOGLE_CLIENT_SECRET=your-google-client-secret-here
"""
    
    with open(env_path, 'w') as f:
        f.write(env_content)
    print(f"[OK] Created .env file at: {env_path}")

def check_runtime_config():
    """Check what database the app is actually using at runtime"""
    print("\n" + "=" * 60)
    print("Runtime Configuration Check")
    print("=" * 60)
    
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from app import create_app
        from app.config import Config
        
        app = create_app(Config)
        with app.app_context():
            db_name = app.config['DB_NAME']
            db_host = app.config['DB_HOST']
            db_user = app.config['DB_USER']
            
            print(f"Database Name: {db_name}")
            print(f"Database Host: {db_host}")
            print(f"Database User: {db_user}")
            
            if db_name == 'modern_school':
                print("\n[ERROR] Application is configured to use 'modern_school' database!")
                print("[ACTION] Please update .env file and restart the application")
                return False
            elif db_name == 'meru_logistics':
                print("\n[OK] Application is correctly configured to use 'meru_logistics'")
                return True
            else:
                print(f"\n[WARNING] Application is using database: {db_name}")
                print("[INFO] Expected: meru_logistics")
                return False
                
    except Exception as e:
        print(f"[ERROR] Could not check runtime configuration: {str(e)}")
        return False

if __name__ == '__main__':
    print("\n" + "=" * 60)
    print("Meru Logistics - Database Configuration Fixer")
    print("=" * 60 + "\n")
    
    # Check and fix .env file
    was_fixed = check_env_file()
    
    # Check runtime configuration
    runtime_ok = check_runtime_config()
    
    print("\n" + "=" * 60)
    if was_fixed:
        print("[ACTION REQUIRED] .env file was updated. Please restart your Flask server.")
    elif runtime_ok:
        print("[OK] Configuration is correct!")
    else:
        print("[ACTION REQUIRED] Please check your configuration and restart the server.")
    print("=" * 60 + "\n")

