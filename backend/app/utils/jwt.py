import jwt
import datetime
from flask import current_app
from app.models.database import get_db_connection

def generate_tokens(user_id, email, role, user_type='user'):
    """Generate access and refresh tokens
    
    Args:
        user_id: ID from users or employees table
        email: User email
        role: User role
        user_type: 'user' or 'employee' - indicates which table the ID comes from
    """
    secret_key = current_app.config['JWT_SECRET_KEY']
    access_expires = datetime.timedelta(seconds=current_app.config['JWT_ACCESS_TOKEN_EXPIRES'])
    refresh_expires = datetime.timedelta(seconds=current_app.config['JWT_REFRESH_TOKEN_EXPIRES'])
    
    # Access token
    access_token = jwt.encode({
        'user_id': user_id,
        'email': email,
        'role': role,
        'user_type': user_type,
        'exp': datetime.datetime.utcnow() + access_expires,
        'iat': datetime.datetime.utcnow(),
        'type': 'access'
    }, secret_key, algorithm='HS256')
    
    # Refresh token
    refresh_token = jwt.encode({
        'user_id': user_id,
        'email': email,
        'user_type': user_type,
        'exp': datetime.datetime.utcnow() + refresh_expires,
        'iat': datetime.datetime.utcnow(),
        'type': 'refresh'
    }, secret_key, algorithm='HS256')
    
    # Store refresh token in database
    try:
        conn = get_db_connection()
        with conn.cursor() as cursor:
            expires_at = datetime.datetime.utcnow() + refresh_expires
            # Check if user_type column exists, if not use old schema
            cursor.execute("""
                SELECT COUNT(*) as count FROM information_schema.columns 
                WHERE table_schema = DATABASE() 
                AND table_name = 'refresh_tokens' 
                AND column_name = 'user_type'
            """)
            has_user_type = cursor.fetchone()['count'] > 0
            
            if has_user_type:
                # New schema with user_type
                cursor.execute(
                    """INSERT INTO refresh_tokens (user_id, user_type, token, expires_at)
                       VALUES (%s, %s, %s, %s)""",
                    (user_id, user_type, refresh_token, expires_at)
                )
            else:
                # Old schema - only store if user_type is 'user' (has foreign key)
                if user_type == 'user':
                    cursor.execute(
                        """INSERT INTO refresh_tokens (user_id, token, expires_at)
                           VALUES (%s, %s, %s)""",
                        (user_id, refresh_token, expires_at)
                    )
                # For employees, skip storing in old schema to avoid FK error
            conn.commit()
        conn.close()
    except Exception as e:
        # Log error but don't fail token generation
        current_app.logger.warning(f"Error storing refresh token: {str(e)}")
    
    return {
        'access_token': access_token,
        'refresh_token': refresh_token
    }

def verify_token(token, token_type='access'):
    """Verify and decode JWT token"""
    try:
        secret_key = current_app.config['JWT_SECRET_KEY']
        decoded = jwt.decode(token, secret_key, algorithms=['HS256'])
        
        if decoded.get('type') != token_type:
            return None
        
        return decoded
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
