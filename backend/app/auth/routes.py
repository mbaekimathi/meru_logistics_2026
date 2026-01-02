from flask import Blueprint, request, jsonify, current_app
from app.models.database import get_db_connection
from app.utils.jwt import generate_tokens
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
import requests

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/test', methods=['GET'])
def test():
    """Test endpoint to verify blueprint is working"""
    return jsonify({
        "success": True,
        "data": {"message": "Auth blueprint is working"},
        "error": None
    }), 200

@auth_bp.route('/google', methods=['POST'])
def google_login():
    """
    Handle Google OAuth login
    Expects either:
    1. credential (JWT token from Google Sign-In)
    2. access_token (from OAuth2 flow)
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                "success": False,
                "data": None,
                "error": "No data provided"
            }), 400
        
        user_info = None
        google_id = None
        email = None
        name = None
        picture = None
        
        # Handle credential (JWT from Google Sign-In)
        if 'credential' in data:
            credential = data['credential']
            try:
                # Verify the credential
                idinfo = id_token.verify_oauth2_token(
                    credential,
                    google_requests.Request(),
                    current_app.config['GOOGLE_CLIENT_ID']
                )
                
                if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                    raise ValueError('Wrong issuer.')
                
                user_info = idinfo
                google_id = idinfo.get('sub')
                email = idinfo.get('email')
                name = idinfo.get('name')
                picture = idinfo.get('picture')
                
            except ValueError as e:
                return jsonify({
                    "success": False,
                    "data": None,
                    "error": f"Invalid credential: {str(e)}"
                }), 400
        
        # Handle access_token (from OAuth2 flow)
        elif 'access_token' in data:
            access_token = data['access_token']
            
            # Get user info from Google
            user_info_response = requests.get(
                'https://www.googleapis.com/oauth2/v2/userinfo',
                headers={'Authorization': f'Bearer {access_token}'}
            )
            
            if user_info_response.status_code != 200:
                return jsonify({
                    "success": False,
                    "data": None,
                    "error": "Failed to verify access token with Google"
                }), 400
            
            user_info = user_info_response.json()
            google_id = user_info.get('id')
            email = user_info.get('email')
            name = user_info.get('name')
            picture = user_info.get('picture')
        
        # Handle user_info directly (if provided)
        elif 'user_info' in data:
            user_info = data['user_info']
            google_id = user_info.get('id') or user_info.get('sub')
            email = user_info.get('email')
            name = user_info.get('name')
            picture = user_info.get('picture')
        
        else:
            return jsonify({
                "success": False,
                "data": None,
                "error": "No valid authentication data provided"
            }), 400
        
        if not email:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Email not provided by Google"
            }), 400
        
        # Get or create user in database
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if user exists
                cursor.execute(
                    "SELECT id, email, full_name, role, phone, is_active FROM users WHERE email = %s",
                    (email,)
                )
                user = cursor.fetchone()
                
                if user:
                    user_id = user['id']
                    # Update user info if needed
                    if name and name != user['full_name']:
                        cursor.execute(
                            "UPDATE users SET full_name = %s WHERE id = %s",
                            (name, user_id)
                        )
                else:
                    # Create new user with default role
                    cursor.execute(
                        """INSERT INTO users (email, full_name, role, password_hash, is_active)
                           VALUES (%s, %s, %s, %s, %s)""",
                        (email, name or email.split('@')[0], 'KWETU_EMPLOYEE', 'google_oauth', True)
                    )
                    user_id = cursor.lastrowid
                    
                    # Fetch the created user
                    cursor.execute(
                        "SELECT id, email, full_name, role, phone, is_active FROM users WHERE id = %s",
                        (user_id,)
                    )
                    user = cursor.fetchone()
                
                conn.commit()
                
                # Generate JWT tokens
                tokens = generate_tokens(user_id, user['email'], user['role'], user_type='user')
                
                return jsonify({
                    "success": True,
                    "data": {
                        "user": {
                            "id": user['id'],
                            "email": user['email'],
                            "name": user['full_name'],
                            "role": user['role'],
                            "avatar": picture
                        },
                        "access_token": tokens['access_token'],
                        "refresh_token": tokens['refresh_token']
                    },
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Authentication error: {str(e)}"
        }), 500

