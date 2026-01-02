"""Database initialization - creates database and tables if they don't exist, and updates schema changes"""
import pymysql
from flask import current_app
import os

def get_db_connection_without_db():
    """Create a database connection without specifying a database (for creating the DB)"""
    return pymysql.connect(
        host=current_app.config['DB_HOST'],
        port=current_app.config['DB_PORT'],
        user=current_app.config['DB_USER'],
        password=current_app.config['DB_PASSWORD'],
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=True
    )

def database_exists(conn, db_name):
    """Check if database exists"""
    try:
        with conn.cursor() as cursor:
            cursor.execute("SHOW DATABASES LIKE %s", (db_name,))
            result = cursor.fetchone()
            return result is not None
    except Exception as e:
        print(f"[ERROR] Error checking if database exists: {str(e)}")
        return False

def create_database(conn, db_name):
    """Create database if it doesn't exist"""
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS {db_name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
            print(f"[OK] Database '{db_name}' created or already exists")
            return True
    except Exception as e:
        print(f"[ERROR] Error creating database: {str(e)}")
        return False

def table_exists(conn, table_name):
    """Check if a table exists in the current database"""
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = %s",
                (table_name,)
            )
            result = cursor.fetchone()
            return result['count'] > 0
    except Exception as e:
        print(f"[ERROR] Error checking if table '{table_name}' exists: {str(e)}")
        return False

def column_exists(conn, table_name, column_name):
    """Check if a column exists in a table"""
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT COUNT(*) as count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = %s AND column_name = %s",
                (table_name, column_name)
            )
            result = cursor.fetchone()
            return result['count'] > 0
    except Exception as e:
        print(f"[ERROR] Error checking if column '{column_name}' exists in '{table_name}': {str(e)}")
        return False

def get_column_info(conn, table_name, column_name):
    """Get information about an existing column"""
    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_KEY, EXTRA
                FROM information_schema.columns 
                WHERE table_schema = DATABASE() 
                AND table_name = %s 
                AND column_name = %s
            """, (table_name, column_name))
            return cursor.fetchone()
    except Exception as e:
        return None

def index_exists(conn, table_name, index_name):
    """Check if an index exists in a table"""
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT COUNT(*) as count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = %s AND index_name = %s",
                (table_name, index_name)
            )
            result = cursor.fetchone()
            return result['count'] > 0
    except Exception as e:
        print(f"[ERROR] Error checking if index '{index_name}' exists in '{table_name}': {str(e)}")
        return False

def add_missing_column(conn, table_name, column_name, column_def):
    """Add a missing column to a table, or skip if it already exists with different definition"""
    try:
        # Check if column already exists
        if column_exists(conn, table_name, column_name):
            col_info = get_column_info(conn, table_name, column_name)
            if col_info:
                print(f"[INFO] Column '{column_name}' already exists in '{table_name}' (type: {col_info['COLUMN_TYPE']})")
                return True
        
        # Column doesn't exist, add it
        with conn.cursor() as cursor:
            cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_def}")
            print(f"[OK] Added column '{column_name}' to '{table_name}'")
            return True
    except Exception as e:
        error_msg = str(e)
        # Check if it's a duplicate key error (column might exist with different name/constraints)
        if "Duplicate" in error_msg or "already exists" in error_msg.lower():
            print(f"[INFO] Column '{column_name}' may already exist in '{table_name}' with different definition - skipping")
            return True
        print(f"[WARNING] Could not add column '{column_name}' to '{table_name}': {error_msg}")
        return False

def add_missing_index(conn, table_name, index_name, index_def):
    """Add a missing index to a table, or skip if it already exists or column doesn't exist"""
    try:
        # Check if index already exists
        if index_exists(conn, table_name, index_name):
            print(f"[INFO] Index '{index_name}' already exists in '{table_name}'")
            return True
        
        # Check if the column(s) exist before trying to create index
        columns = [col.strip() for col in index_def.split(',')]
        for col in columns:
            if not column_exists(conn, table_name, col):
                print(f"[INFO] Cannot create index '{index_name}' - column '{col}' doesn't exist in '{table_name}'")
                return False
        
        with conn.cursor() as cursor:
            cursor.execute(f"ALTER TABLE {table_name} ADD INDEX {index_name} ({index_def})")
            print(f"[OK] Added index '{index_name}' to '{table_name}'")
            return True
    except Exception as e:
        error_msg = str(e)
        if "Duplicate key name" in error_msg or "already exists" in error_msg.lower():
            print(f"[INFO] Index '{index_name}' may already exist in '{table_name}' - skipping")
            return True
        print(f"[WARNING] Could not add index '{index_name}' to '{table_name}': {error_msg}")
        return False

def update_users_table(conn):
    """Create or update users table with all required columns and indexes"""
    from app.models.database import get_db_connection
    db_conn = get_db_connection()
    
    try:
        with db_conn.cursor() as cursor:
            # Create table if it doesn't exist
            if not table_exists(db_conn, 'users'):
                print("[INFO] Creating 'users' table...")
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS users (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        email VARCHAR(255) NOT NULL UNIQUE,
                        full_name VARCHAR(255),
                        password_hash VARCHAR(255),
                        role VARCHAR(50) DEFAULT 'KWETU_EMPLOYEE',
                        phone VARCHAR(50),
                        is_active BOOLEAN DEFAULT TRUE,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        INDEX idx_email (email),
                        INDEX idx_role (role)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """)
                print("[OK] 'users' table created")
            else:
                print("[OK] 'users' table exists - checking for updates...")
                # Check and add missing columns
                columns_to_check = [
                    ('id', 'INT AUTO_INCREMENT PRIMARY KEY'),
                    ('email', 'VARCHAR(255) NOT NULL UNIQUE'),
                    ('full_name', 'VARCHAR(255)'),
                    ('password_hash', 'VARCHAR(255)'),
                    ('role', "VARCHAR(50) DEFAULT 'KWETU_EMPLOYEE'"),
                    ('phone', 'VARCHAR(50)'),
                    ('is_active', 'BOOLEAN DEFAULT TRUE'),
                    ('created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'),
                    ('updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
                ]
                
                for col_name, col_def in columns_to_check:
                    if not column_exists(db_conn, 'users', col_name):
                        add_missing_column(db_conn, 'users', col_name, f"{col_name} {col_def}")
                
                # Check and add missing indexes
                indexes_to_check = [
                    ('idx_email', 'email'),
                    ('idx_role', 'role'),
                ]
                
                for idx_name, idx_cols in indexes_to_check:
                    if not index_exists(db_conn, 'users', idx_name):
                        add_missing_index(db_conn, 'users', idx_name, idx_cols)
                
                print("[OK] 'users' table verified/updated")
            
            db_conn.commit()
            return True
            
    except Exception as e:
        print(f"[ERROR] Error updating 'users' table: {str(e)}")
        import traceback
        traceback.print_exc()
        db_conn.rollback()
        return False
    finally:
        db_conn.close()

def update_refresh_tokens_table(conn):
    """Create or update refresh_tokens table with all required columns and indexes"""
    from app.models.database import get_db_connection
    db_conn = get_db_connection()
    
    try:
        with db_conn.cursor() as cursor:
            # Create table if it doesn't exist
            if not table_exists(db_conn, 'refresh_tokens'):
                print("[INFO] Creating 'refresh_tokens' table...")
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS refresh_tokens (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL,
                        user_type ENUM('user', 'employee', 'shop') DEFAULT 'user',
                        token VARCHAR(512) NOT NULL,
                        expires_at TIMESTAMP NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_user_id (user_id),
                        INDEX idx_user_type (user_type),
                        INDEX idx_expires_at (expires_at),
                        INDEX idx_user_id_type (user_id, user_type)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """)
                print("[OK] 'refresh_tokens' table created")
            else:
                print("[OK] 'refresh_tokens' table exists - checking for updates...")
                
                # Check if user_type column exists, if not add it
                if not column_exists(db_conn, 'refresh_tokens', 'user_type'):
                    print("[INFO] Adding 'user_type' column to 'refresh_tokens' table...")
                    try:
                        # First, try to remove foreign key constraint if it exists
                        cursor.execute("""
                            SELECT CONSTRAINT_NAME 
                            FROM information_schema.table_constraints 
                            WHERE table_schema = DATABASE() 
                            AND table_name = 'refresh_tokens' 
                            AND constraint_type = 'FOREIGN KEY'
                            AND constraint_name LIKE '%user_id%'
                        """)
                        fk_result = cursor.fetchone()
                        if fk_result:
                            fk_name = fk_result['CONSTRAINT_NAME']
                            print(f"[INFO] Removing foreign key constraint '{fk_name}'...")
                            cursor.execute(f"ALTER TABLE refresh_tokens DROP FOREIGN KEY {fk_name}")
                            print("[OK] Foreign key constraint removed")
                    except Exception as e:
                        print(f"[INFO] Could not remove foreign key (may not exist): {str(e)}")
                    
                    # Add user_type column
                    cursor.execute("""
                        ALTER TABLE refresh_tokens 
                        ADD COLUMN user_type ENUM('user', 'employee', 'shop') DEFAULT 'user' AFTER user_id
                    """)
                    print("[OK] Added 'user_type' column")
                    
                    # Add indexes for user_type
                    if not index_exists(db_conn, 'refresh_tokens', 'idx_user_type'):
                        add_missing_index(db_conn, 'refresh_tokens', 'idx_user_type', 'user_type')
                    if not index_exists(db_conn, 'refresh_tokens', 'idx_user_id_type'):
                        add_missing_index(db_conn, 'refresh_tokens', 'idx_user_id_type', 'user_id, user_type')
                else:
                    # Column exists, check if it needs to be updated to include 'shop'
                    col_info = get_column_info(db_conn, 'refresh_tokens', 'user_type')
                    if col_info and 'enum' in col_info['COLUMN_TYPE'].lower():
                        enum_values_str = col_info['COLUMN_TYPE'].replace('enum(', '').replace(')', '').replace("'", "")
                        enum_values = [v.strip() for v in enum_values_str.split(',')]
                        
                        if 'shop' not in enum_values:
                            print("[INFO] Updating 'user_type' ENUM to include 'shop'...")
                            try:
                                # Add 'shop' to existing ENUM
                                new_enum_values = enum_values + ['shop']
                                new_enum_str = ", ".join(f"'{v}'" for v in new_enum_values)
                                cursor.execute(f"""
                                    ALTER TABLE refresh_tokens 
                                    MODIFY COLUMN user_type ENUM({new_enum_str}) DEFAULT 'user'
                                """)
                                print("[OK] 'user_type' ENUM updated to include 'shop'")
                            except Exception as e:
                                print(f"[WARNING] Could not update 'user_type' ENUM: {str(e)}")
                
                # Check and add missing columns
                columns_to_check = [
                    ('id', 'INT AUTO_INCREMENT PRIMARY KEY'),
                    ('user_id', 'INT NOT NULL'),
                    ('token', 'VARCHAR(512) NOT NULL'),
                    ('expires_at', 'TIMESTAMP NOT NULL'),
                    ('created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'),
                ]
                
                for col_name, col_def in columns_to_check:
                    if not column_exists(db_conn, 'refresh_tokens', col_name):
                        add_missing_column(db_conn, 'refresh_tokens', col_name, f"{col_name} {col_def}")
                
                # Check and add missing indexes
                indexes_to_check = [
                    ('idx_user_id', 'user_id'),
                    ('idx_expires_at', 'expires_at'),
                ]
                
                for idx_name, idx_cols in indexes_to_check:
                    if not index_exists(db_conn, 'refresh_tokens', idx_name):
                        add_missing_index(db_conn, 'refresh_tokens', idx_name, idx_cols)
                
                # Check foreign key (this is more complex, so we'll just try to add it if missing)
                try:
                    cursor.execute("""
                        SELECT COUNT(*) as count FROM information_schema.table_constraints 
                        WHERE table_schema = DATABASE() 
                        AND table_name = 'refresh_tokens' 
                        AND constraint_type = 'FOREIGN KEY'
                        AND constraint_name LIKE '%user_id%'
                    """)
                    fk_exists = cursor.fetchone()['count'] > 0
                    if not fk_exists:
                        print("[INFO] Adding foreign key constraint...")
                        cursor.execute("""
                            ALTER TABLE refresh_tokens 
                            ADD CONSTRAINT fk_refresh_tokens_user_id 
                            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                        """)
                        print("[OK] Foreign key constraint added")
                except Exception as e:
                    # Foreign key might already exist with different name, that's okay
                    pass
                
                print("[OK] 'refresh_tokens' table verified/updated")
            
            db_conn.commit()
            return True
            
    except Exception as e:
        print(f"[ERROR] Error updating 'refresh_tokens' table: {str(e)}")
        import traceback
        traceback.print_exc()
        db_conn.rollback()
        return False
    finally:
        db_conn.close()

def update_employees_table(conn):
    """Create or update employees table with all required columns and indexes"""
    from app.models.database import get_db_connection
    db_conn = get_db_connection()
    
    try:
        with db_conn.cursor() as cursor:
            # Create table if it doesn't exist
            if not table_exists(db_conn, 'employees'):
                print("[INFO] Creating 'employees' table...")
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS employees (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        full_name VARCHAR(255) NOT NULL,
                        email VARCHAR(255) NOT NULL UNIQUE,
                        phone_number VARCHAR(50) NOT NULL,
                        login_code VARCHAR(4) NOT NULL UNIQUE,
                        password_hash VARCHAR(255) NOT NULL,
                        profile_picture VARCHAR(500),
                        id_document_front VARCHAR(500),
                        id_document_back VARCHAR(500),
                        role ENUM('KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_EMPLOYEE', 'KWETU_RIDER', 'KWETU_SALES', 'KWETU_CUSTOMERCARE', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT') DEFAULT 'KWETU_EMPLOYEE',
                        status ENUM('pending_approval', 'active', 'suspended') DEFAULT 'pending_approval',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        INDEX idx_email (email),
                        INDEX idx_login_code (login_code),
                        INDEX idx_status (status)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """)
                print("[OK] 'employees' table created")
            else:
                print("[OK] 'employees' table exists - checking for updates...")
                
                # Check if role column exists and needs to be updated
                if column_exists(db_conn, 'employees', 'role'):
                    col_info = get_column_info(db_conn, 'employees', 'role')
                    
                    # Check if column is VARCHAR and needs to be converted to ENUM
                    if col_info and 'varchar' in col_info['COLUMN_TYPE'].lower():
                        print("[INFO] Updating 'role' column from VARCHAR to ENUM...")
                        try:
                            # First migrate any TECHNICIAN values to ACCOUNTS
                            cursor.execute("""
                                UPDATE employees 
                                SET role = 'KWETU_ACCOUNTS' 
                                WHERE role = 'KWETU_TECHNICIAN'
                            """)
                            if cursor.rowcount > 0:
                                print(f"[OK] Migrated {cursor.rowcount} employee(s) from KWETU_TECHNICIAN to KWETU_ACCOUNTS")
                            
                            cursor.execute("""
                                ALTER TABLE employees 
                                MODIFY COLUMN role ENUM('KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_EMPLOYEE', 'KWETU_RIDER', 'KWETU_SALES', 'KWETU_CUSTOMERCARE', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT') 
                                DEFAULT 'KWETU_EMPLOYEE'
                            """)
                            print("[OK] 'role' column updated to ENUM")
                            db_conn.commit()
                        except Exception as e:
                            print(f"[WARNING] Could not update 'role' column: {str(e)}")
                            db_conn.rollback()
                    # If column is already ENUM, check if it needs updating (e.g., TECHNICIAN -> ACCOUNTS)
                    elif col_info and 'enum' in col_info['COLUMN_TYPE'].lower():
                        current_enum = col_info['COLUMN_TYPE']
                        # Check if ENUM still contains TECHNICIAN but not ACCOUNTS
                        if 'KWETU_TECHNICIAN' in current_enum and 'KWETU_ACCOUNTS' not in current_enum:
                            print("[INFO] Migrating from KWETU_TECHNICIAN to KWETU_ACCOUNTS...")
                            try:
                                # Step 1: First add ACCOUNTS to ENUM (keeping TECHNICIAN temporarily)
                                print("[INFO] Step 1: Adding KWETU_ACCOUNTS to ENUM...")
                                cursor.execute("""
                                    ALTER TABLE employees 
                                    MODIFY COLUMN role ENUM('KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_EMPLOYEE', 'KWETU_RIDER', 'KWETU_SALES', 'KWETU_CUSTOMERCARE', 'KWETU_TECHNICIAN', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT') 
                                    DEFAULT 'KWETU_EMPLOYEE'
                                """)
                                db_conn.commit()
                                print("[OK] Added KWETU_ACCOUNTS to ENUM")
                                
                                # Step 2: Migrate all TECHNICIAN records to ACCOUNTS
                                print("[INFO] Step 2: Migrating employee records...")
                                cursor.execute("""
                                    UPDATE employees 
                                    SET role = 'KWETU_ACCOUNTS' 
                                    WHERE role = 'KWETU_TECHNICIAN'
                                """)
                                migrated_count = cursor.rowcount
                                if migrated_count > 0:
                                    print(f"[OK] Migrated {migrated_count} employee(s) from KWETU_TECHNICIAN to KWETU_ACCOUNTS")
                                db_conn.commit()
                                
                                # Step 3: Remove TECHNICIAN from ENUM
                                print("[INFO] Step 3: Removing KWETU_TECHNICIAN from ENUM...")
                                cursor.execute("""
                                    ALTER TABLE employees 
                                    MODIFY COLUMN role ENUM('KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_EMPLOYEE', 'KWETU_RIDER', 'KWETU_SALES', 'KWETU_CUSTOMERCARE', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT') 
                                    DEFAULT 'KWETU_EMPLOYEE'
                                """)
                                db_conn.commit()
                                print("[OK] 'role' ENUM updated (KWETU_TECHNICIAN -> KWETU_ACCOUNTS)")
                            except Exception as e:
                                print(f"[WARNING] Could not update 'role' ENUM: {str(e)}")
                                import traceback
                                traceback.print_exc()
                                db_conn.rollback()
                        elif 'KWETU_ACCOUNTS' in current_enum:
                            # ENUM already has ACCOUNTS, but check if TECHNICIAN still exists and migrate any remaining records
                            if 'KWETU_TECHNICIAN' in current_enum:
                                try:
                                    cursor.execute("""
                                        UPDATE employees 
                                        SET role = 'KWETU_ACCOUNTS' 
                                        WHERE role = 'KWETU_TECHNICIAN'
                                    """)
                                    if cursor.rowcount > 0:
                                        print(f"[OK] Migrated {cursor.rowcount} employee(s) from KWETU_TECHNICIAN to KWETU_ACCOUNTS")
                                    db_conn.commit()
                                except Exception as e:
                                    print(f"[INFO] Could not migrate remaining TECHNICIAN records: {str(e)}")
                                    db_conn.rollback()
                            print("[OK] 'role' ENUM already contains KWETU_ACCOUNTS")
                
                # Check and add missing columns
                columns_to_check = [
                    ('id', 'INT AUTO_INCREMENT PRIMARY KEY'),
                    ('full_name', 'VARCHAR(255) NOT NULL'),
                    ('email', 'VARCHAR(255) NOT NULL UNIQUE'),
                    ('phone_number', 'VARCHAR(50) NOT NULL'),
                    ('login_code', 'VARCHAR(4) NOT NULL UNIQUE'),
                    ('password_hash', 'VARCHAR(255) NOT NULL'),
                    ('profile_picture', 'VARCHAR(500)'),
                    ('id_document_front', 'VARCHAR(500)'),
                    ('id_document_back', 'VARCHAR(500)'),
                    ('role', "ENUM('KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_EMPLOYEE', 'KWETU_RIDER', 'KWETU_SALES', 'KWETU_CUSTOMERCARE', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT') DEFAULT 'KWETU_EMPLOYEE'"),
                    ('status', "ENUM('pending_approval', 'active', 'suspended') DEFAULT 'pending_approval'"),
                    ('created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'),
                    ('updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
                ]
                
                for col_name, col_def in columns_to_check:
                    if not column_exists(db_conn, 'employees', col_name):
                        add_missing_column(db_conn, 'employees', col_name, f"{col_name} {col_def}")
                
                # Check and add missing indexes
                indexes_to_check = [
                    ('idx_email', 'email'),
                    ('idx_login_code', 'login_code'),
                    ('idx_status', 'status'),
                ]
                
                for idx_name, idx_cols in indexes_to_check:
                    if not index_exists(db_conn, 'employees', idx_name):
                        add_missing_index(db_conn, 'employees', idx_name, idx_cols)
                
                print("[OK] 'employees' table verified/updated")
            
            db_conn.commit()
            return True
            
    except Exception as e:
        print(f"[ERROR] Error updating 'employees' table: {str(e)}")
        import traceback
        traceback.print_exc()
        db_conn.rollback()
        return False
    finally:
        db_conn.close()

def update_shops_table(conn):
    """Create or update shops table with all required columns and indexes"""
    from app.models.database import get_db_connection
    db_conn = get_db_connection()
    
    try:
        with db_conn.cursor() as cursor:
            # Create table if it doesn't exist
            if not table_exists(db_conn, 'shops'):
                print("[INFO] Creating 'shops' table...")
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS shops (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        shop_name VARCHAR(255) NOT NULL,
                        category VARCHAR(100) NOT NULL,
                        email VARCHAR(255) NOT NULL UNIQUE,
                        phone_number VARCHAR(50) NOT NULL,
                        login_code VARCHAR(6) NOT NULL UNIQUE,
                        password_hash VARCHAR(255) NOT NULL,
                        profile_image VARCHAR(500),
                        business_registration_document VARCHAR(500),
                        location_name VARCHAR(255),
                        longitude DECIMAL(10, 8),
                        latitude DECIMAL(10, 8),
                        status ENUM('pending_approval', 'active', 'suspended') DEFAULT 'pending_approval',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        INDEX idx_email (email),
                        INDEX idx_login_code (login_code),
                        INDEX idx_status (status)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """)
                print("[OK] 'shops' table created")
            else:
                print("[OK] 'shops' table exists - checking for updates...")
                
                # Check and add missing columns
                columns_to_check = [
                    ('id', 'INT AUTO_INCREMENT PRIMARY KEY'),
                    ('shop_name', 'VARCHAR(255) NOT NULL'),
                    ('category', 'VARCHAR(100) NOT NULL'),
                    ('email', 'VARCHAR(255) NOT NULL UNIQUE'),
                    ('phone_number', 'VARCHAR(50) NOT NULL'),
                    ('login_code', 'VARCHAR(6) NOT NULL UNIQUE'),
                    ('password_hash', 'VARCHAR(255) NOT NULL'),
                    ('profile_image', 'VARCHAR(500)'),
                    ('business_registration_document', 'VARCHAR(500)'),
                    ('location_name', 'VARCHAR(255)'),
                    ('longitude', 'DECIMAL(10, 8)'),
                    ('latitude', 'DECIMAL(10, 8)'),
                    ('status', "ENUM('pending_approval', 'active', 'suspended') DEFAULT 'pending_approval'"),
                    ('created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'),
                    ('updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
                ]
                
                for col_name, col_def in columns_to_check:
                    if not column_exists(db_conn, 'shops', col_name):
                        add_missing_column(db_conn, 'shops', col_name, f"{col_name} {col_def}")
                
                # Check and add missing indexes
                indexes_to_check = [
                    ('idx_email', 'email'),
                    ('idx_login_code', 'login_code'),
                    ('idx_status', 'status'),
                ]
                
                for idx_name, idx_cols in indexes_to_check:
                    if not index_exists(db_conn, 'shops', idx_name):
                        add_missing_index(db_conn, 'shops', idx_name, idx_cols)
                
                print("[OK] 'shops' table verified/updated")
            
            db_conn.commit()
            return True
            
    except Exception as e:
        print(f"[ERROR] Error updating 'shops' table: {str(e)}")
        import traceback
        traceback.print_exc()
        db_conn.rollback()
        return False
    finally:
        db_conn.close()

def create_tables():
    """Create all required tables if they don't exist and update schema changes"""
    # Update each table (creates if missing, updates if exists)
    update_users_table(None)
    update_refresh_tokens_table(None)
    update_employees_table(None)
    update_shops_table(None)
    
    print("[OK] All tables verified/updated successfully")
    return True

def initialize_database():
    """Initialize database and tables - called on app startup"""
    print("\n" + "=" * 60)
    print("Initializing Database...")
    print("=" * 60)
    
    db_name = current_app.config['DB_NAME']
    
    try:
        # First, connect without specifying database to check/create the database
        conn = get_db_connection_without_db()
        
        # Check if database exists
        if not database_exists(conn, db_name):
            print(f"[INFO] Database '{db_name}' does not exist. Creating...")
            if not create_database(conn, db_name):
                print(f"[ERROR] Failed to create database '{db_name}'")
                conn.close()
                return False
        else:
            print(f"[OK] Database '{db_name}' exists")
        
        conn.close()
        
        # Now connect to the specific database and create/update tables
        print(f"[INFO] Checking/updating tables in database '{db_name}'...")
        create_tables()
        
        print("=" * 60)
        print("[OK] Database initialization completed!")
        print("=" * 60 + "\n")
        return True
        
    except Exception as e:
        print(f"[ERROR] Database initialization failed: {str(e)}")
        import traceback
        traceback.print_exc()
        print("=" * 60 + "\n")
        return False
