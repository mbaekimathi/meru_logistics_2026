import os
from dotenv import load_dotenv

load_dotenv()

def _is_hosted():
    """Check if running in hosted environment"""
    env = os.getenv('ENVIRONMENT', 'local').lower()
    deployment_env = os.getenv('DEPLOYMENT_ENV', '').lower()
    return env == 'hosted' or deployment_env == 'hosted'

# Determine database credentials based on environment
_is_hosted_env = _is_hosted()

if _is_hosted_env:
    # cPanel hosting credentials
    _db_config = {
        'DB_HOST': 'localhost',
        'DB_PORT': 3306,
        'DB_USER': 'kwetude1_meru_logistics',
        'DB_PASSWORD': 'Itskimathi007',
        'DB_NAME': 'kwetude1_meru_logistics'
    }
else:
    # Local development credentials (can be overridden by .env)
    _db_config = {
        'DB_HOST': os.getenv('DB_HOST', 'localhost'),
        'DB_PORT': int(os.getenv('DB_PORT', 3306)),
        'DB_USER': os.getenv('DB_USER', 'root'),
        'DB_PASSWORD': os.getenv('DB_PASSWORD', ''),
        'DB_NAME': os.getenv('DB_NAME', 'meru_logistics')
    }

class Config:
    # Environment detection
    ENVIRONMENT = os.getenv('ENVIRONMENT', 'local').lower()
    IS_HOSTED = _is_hosted_env
    
    # Database Configuration - Auto-detect based on environment
    DB_HOST = _db_config['DB_HOST']
    DB_PORT = _db_config['DB_PORT']
    DB_USER = _db_config['DB_USER']
    DB_PASSWORD = _db_config['DB_PASSWORD']
    DB_NAME = _db_config['DB_NAME']
    
    @classmethod
    def validate_db_name(cls):
        """Validate database name and warn if incorrect"""
        db_name = cls.DB_NAME
        if db_name == 'modern_school':
            print("\n" + "!" * 60)
            print("WARNING: Database is set to 'modern_school'!")
            print("Expected: 'meru_logistics'")
            print("Please update your .env file with: DB_NAME=meru_logistics")
            print("Run: python backend/check_and_fix_db.py to fix automatically")
            print("!" * 60 + "\n")
        elif db_name == 'meru_delveries':
            print("\n" + "!" * 60)
            print("WARNING: Database is set to 'meru_delveries'!")
            print("Expected: 'meru_logistics'")
            print("Please update your .env file with: DB_NAME=meru_logistics")
            print("Run: python backend/check_and_fix_db.py to fix automatically")
            print("!" * 60 + "\n")
    
    # JWT Configuration
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'change-this-secret-key')
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 3600))
    JWT_REFRESH_TOKEN_EXPIRES = int(os.getenv('JWT_REFRESH_TOKEN_EXPIRES', 86400))
    
    # Flask Configuration
    SECRET_KEY = os.getenv('SECRET_KEY', 'change-this-secret-key')
    FLASK_ENV = os.getenv('FLASK_ENV', 'development')
    DEBUG = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'
    
    # Redis Configuration
    REDIS_HOST = os.getenv('REDIS_HOST', 'localhost')
    REDIS_PORT = int(os.getenv('REDIS_PORT', 6379))
    REDIS_DB = int(os.getenv('REDIS_DB', 0))
    
    # Google OAuth Configuration
    # IMPORTANT: Never commit secrets to git! Use environment variables only.
    GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID', '')
    GOOGLE_CLIENT_SECRET = os.getenv('GOOGLE_CLIENT_SECRET', '')

