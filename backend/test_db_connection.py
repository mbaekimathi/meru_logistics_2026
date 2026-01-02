"""Test database connection for XAMPP MySQL"""
import sys
import os

# Add the backend directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from app.config import Config
from app.models.database import get_db_connection

def test_connection():
    """Test database connection"""
    app = create_app(Config)
    
    with app.app_context():
        print("=" * 60)
        print("Testing Database Connection (XAMPP MySQL)")
        print("=" * 60)
        print(f"Host: {app.config['DB_HOST']}")
        print(f"Port: {app.config['DB_PORT']}")
        print(f"User: {app.config['DB_USER']}")
        print(f"Database: {app.config['DB_NAME']}")
        print(f"Password: {'*' * len(app.config['DB_PASSWORD']) if app.config['DB_PASSWORD'] else '(empty)'}")
        print("=" * 60)
        
        try:
            conn = get_db_connection()
            print("[OK] Database connection successful!")
            
            # Test query
            with conn.cursor() as cursor:
                cursor.execute("SELECT DATABASE() as db, VERSION() as version")
                result = cursor.fetchone()
                print(f"[OK] Connected to database: {result['db']}")
                print(f"[OK] MySQL version: {result['version']}")
                
                # Check if tables exist
                cursor.execute("SHOW TABLES")
                tables = cursor.fetchall()
                table_names = [list(table.values())[0] for table in tables]
                
                print(f"\n[INFO] Found {len(table_names)} table(s):")
                for table in table_names:
                    print(f"  - {table}")
                
                # Check required tables
                required_tables = ['users', 'employees', 'refresh_tokens']
                missing_tables = [t for t in required_tables if t not in table_names]
                
                if missing_tables:
                    print(f"\n[WARNING] Missing required tables: {', '.join(missing_tables)}")
                    print("[INFO] Please run database_schema.sql to create the tables")
                else:
                    print("\n[OK] All required tables exist!")
            
            conn.close()
            print("\n[OK] Database connection test completed successfully!")
            return True
            
        except Exception as e:
            print(f"\n[ERROR] Database connection failed!")
            print(f"Error: {str(e)}")
            print("\nTroubleshooting:")
            print("1. Make sure XAMPP MySQL is running")
            print("2. Check if database 'meru_logistics' exists")
            print("3. Verify username and password in .env file")
            print("4. Check if MySQL port is 3306 (default)")
            return False

if __name__ == '__main__':
    success = test_connection()
    sys.exit(0 if success else 1)

