from flask import Blueprint, request, jsonify, current_app
from app.models.database import get_db_connection
from app.utils.jwt import generate_tokens
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import os
import uuid
from datetime import datetime

shop_auth_bp = Blueprint('shop_auth', __name__)

@shop_auth_bp.route('/test', methods=['GET'])
def test_shop_route():
    """Test endpoint to verify shop routes are working"""
    return jsonify({
        "success": True,
        "data": {"message": "Shop auth routes are working"},
        "error": None
    }), 200

@shop_auth_bp.route('/check-login-code', methods=['POST'])
def check_login_code():
    """Check if a 6-digit login code is already registered"""
    try:
        if not request.is_json:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Content-Type must be application/json"
            }), 400
        
        data = request.get_json()
        
        if not data:
            return jsonify({
                "success": False,
                "data": None,
                "error": "No data provided"
            }), 400
        
        login_code = data.get('loginCode', '').strip().upper()
        
        if not login_code:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code is required"
            }), 400
        
        if len(login_code) != 6 or not login_code.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code must be exactly 6 digits"
            }), 400
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT id FROM shops WHERE login_code = %s", (login_code,))
                exists = cursor.fetchone()
                
                return jsonify({
                    "success": True,
                    "data": {
                        "exists": exists is not None,
                        "message": "Login code already registered" if exists else "Login code available"
                    },
                    "error": None
                }), 200
        except Exception as e:
            current_app.logger.error(f"Database error checking login code: {str(e)}")
            return jsonify({
                "success": False,
                "data": None,
                "error": "Database error"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error checking login code: {str(e)}")
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

def allowed_file(filename):
    """Check if file extension is allowed"""
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'pdf'}
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def save_uploaded_file(file, subfolder):
    """Save uploaded file and return the relative path"""
    if not file or file.filename == '':
        return None
    
    if not allowed_file(file.filename):
        return None
    
    # Get the backend directory (one level up from app)
    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    uploads_dir = os.path.join(backend_dir, 'uploads', subfolder)
    
    # Create directory if it doesn't exist
    os.makedirs(uploads_dir, exist_ok=True)
    
    # Generate unique filename
    file_ext = file.filename.rsplit('.', 1)[1].lower()
    unique_filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
    file_path = os.path.join(uploads_dir, unique_filename)
    
    # Save file
    file.save(file_path)
    
    # Return relative path for database storage
    return f"uploads/{subfolder}/{unique_filename}"

@shop_auth_bp.route('/signup', methods=['POST'])
def shop_signup():
    """Register a new shop"""
    try:
        # Get form data
        shop_name = request.form.get('shopName', '').strip().upper()
        category = request.form.get('category', '').strip().upper()
        email = request.form.get('email', '').strip().lower()
        phone_number = request.form.get('phoneNumber', '').strip().upper()
        login_code = request.form.get('loginCode', '').strip().upper()
        password = request.form.get('password', '').strip()
        confirm_password = request.form.get('confirmPassword', '').strip()
        location_name = request.form.get('locationName', '').strip().upper()
        longitude = request.form.get('longitude', '').strip()
        latitude = request.form.get('latitude', '').strip()
        accept_terms = request.form.get('acceptTerms', 'false').lower() == 'true'
        
        # Validate required fields
        if not all([shop_name, category, email, phone_number, login_code, password, confirm_password]):
            return jsonify({
                "success": False,
                "data": None,
                "error": "All required fields must be filled"
            }), 400
        
        # Validate login code format (6 digits)
        if len(login_code) != 6 or not login_code.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code must be exactly 6 digits"
            }), 400
        
        # Validate password format (digits only)
        if not password.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Password must contain only digits"
            }), 400
        
        if len(password) < 6:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Password must be at least 6 digits"
            }), 400
        
        # Validate password match
        if password != confirm_password:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Passwords do not match"
            }), 400
        
        # Validate terms acceptance
        if not accept_terms:
            return jsonify({
                "success": False,
                "data": None,
                "error": "You must accept the terms and conditions"
            }), 400
        
        # Validate email format
        if '@' not in email or '.' not in email:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Invalid email format"
            }), 400
        
        # Validate coordinates if provided
        try:
            if longitude:
                longitude = float(longitude)
            else:
                longitude = None
            if latitude:
                latitude = float(latitude)
            else:
                latitude = None
        except ValueError:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Invalid longitude or latitude format"
            }), 400
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if email already exists
                cursor.execute("SELECT id FROM shops WHERE email = %s", (email,))
                if cursor.fetchone():
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Email already registered"
                    }), 400
                
                # Check if login code already exists
                cursor.execute("SELECT id FROM shops WHERE login_code = %s", (login_code,))
                if cursor.fetchone():
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Login code already registered"
                    }), 400
                
                # Handle file uploads
                profile_image_path = None
                business_doc_path = None
                
                if 'profileImage' in request.files:
                    profile_image = request.files['profileImage']
                    if profile_image and profile_image.filename:
                        profile_image_path = save_uploaded_file(profile_image, 'shops/profile_images')
                
                if 'businessDocument' in request.files:
                    business_doc = request.files['businessDocument']
                    if business_doc and business_doc.filename:
                        business_doc_path = save_uploaded_file(business_doc, 'shops/business_documents')
                
                # Hash password
                password_hash = generate_password_hash(password)
                
                # Insert shop
                cursor.execute("""
                    INSERT INTO shops (
                        shop_name, category, email, phone_number, login_code,
                        password_hash, profile_image, business_registration_document,
                        location_name, longitude, latitude, status
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'pending_approval')
                """, (
                    shop_name, category, email, phone_number, login_code,
                    password_hash, profile_image_path, business_doc_path,
                    location_name, longitude, latitude
                ))
                
                shop_id = cursor.lastrowid
                conn.commit()
                
                # Get created shop
                cursor.execute("""
                    SELECT id, shop_name, email, phone_number, login_code,
                           profile_image, status, created_at
                    FROM shops
                    WHERE id = %s
                """, (shop_id,))
                shop = cursor.fetchone()
                
                return jsonify({
                    "success": True,
                    "data": {
                        "shop": shop,
                        "message": "Shop registered successfully. Your account is pending approval."
                    },
                    "error": None
                }), 201
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error during shop signup: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error during shop signup: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@shop_auth_bp.route('/login', methods=['POST'])
def shop_login():
    """Login for shops"""
    try:
        if not request.is_json:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Content-Type must be application/json"
            }), 400
        
        data = request.get_json()
        login_code = data.get('loginCode', '').strip().upper()
        password = data.get('password', '').strip()
        
        if not login_code or not password:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code and password are required"
            }), 400
        
        if len(login_code) != 6 or not login_code.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code must be exactly 6 digits"
            }), 400
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("""
                    SELECT id, shop_name, email, phone_number, login_code,
                           password_hash, profile_image, status
                    FROM shops
                    WHERE login_code = %s
                """, (login_code,))
                shop = cursor.fetchone()
                
                if not shop:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Invalid login code or password"
                    }), 401
                
                # Check password
                if not check_password_hash(shop['password_hash'], password):
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Invalid login code or password"
                    }), 401
                
                # Check if shop is active
                if shop['status'] != 'active':
                    if shop['status'] == 'pending_approval':
                        status_message = 'Your account is pending approval. Please contact support for assistance.'
                    else:
                        status_message = f'Your account is {shop["status"]}. Please contact support for assistance.'
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": status_message
                    }), 403
                
                # Generate tokens
                tokens = generate_tokens(
                    user_id=shop['id'],
                    email=shop['email'],
                    role='SHOP',
                    user_type='shop'
                )
                
                return jsonify({
                    "success": True,
                    "data": {
                        "shop": {
                            "id": shop['id'],
                            "shop_name": shop['shop_name'],
                            "email": shop['email'],
                            "phone_number": shop['phone_number'],
                            "login_code": shop['login_code'],
                            "profile_image": shop['profile_image'],
                            "status": shop['status']
                        },
                        "access_token": tokens['access_token'],
                        "refresh_token": tokens['refresh_token']
                    },
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error during shop login: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error during shop login: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

