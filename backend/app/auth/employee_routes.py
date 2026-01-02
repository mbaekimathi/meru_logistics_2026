from flask import Blueprint, request, jsonify, current_app
from app.models.database import get_db_connection
from app.utils.jwt import generate_tokens
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import os
import uuid
from datetime import datetime

employee_auth_bp = Blueprint('employee_auth', __name__)

@employee_auth_bp.route('/test', methods=['GET'])
def test_employee_route():
    """Test endpoint to verify employee routes are working"""
    return jsonify({
        "success": True,
        "data": {"message": "Employee auth routes are working"},
        "error": None
    }), 200

@employee_auth_bp.route('/check-login-code', methods=['POST'])
def check_login_code():
    """Check if a 4-digit login code is already registered"""
    try:
        # Ensure we return JSON even for errors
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
        
        login_code = data.get('loginCode', '').strip()
        
        if not login_code:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code is required"
            }), 400
        
        if len(login_code) != 4 or not login_code.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code must be exactly 4 digits"
            }), 400
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if login code exists
                cursor.execute(
                    "SELECT id, email, full_name FROM employees WHERE login_code = %s",
                    (login_code,)
                )
                employee = cursor.fetchone()
                
                if employee:
                    return jsonify({
                        "success": True,
                        "data": {
                            "exists": True,
                            "message": "This login code is already registered"
                        },
                        "error": None
                    }), 200
                else:
                    return jsonify({
                        "success": True,
                        "data": {
                            "exists": False,
                            "message": "Login code is available"
                        },
                        "error": None
                    }), 200
                    
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error checking login code: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error checking login code: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

# Allowed file extensions
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'pdf'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def save_uploaded_file(file, folder='uploads'):
    """Save uploaded file and return the file path"""
    if file and allowed_file(file.filename):
        # Create uploads directory if it doesn't exist
        upload_folder = os.path.join(current_app.root_path, '..', folder)
        os.makedirs(upload_folder, exist_ok=True)
        
        # Generate unique filename
        filename = secure_filename(file.filename)
        unique_filename = f"{uuid.uuid4()}_{filename}"
        file_path = os.path.join(upload_folder, unique_filename)
        
        file.save(file_path)
        
        # Return relative path for database storage
        return os.path.join(folder, unique_filename)
    return None

@employee_auth_bp.route('/login', methods=['POST'])
def employee_login():
    """Employee login with 4-digit code and password"""
    try:
        # Ensure we return JSON even for errors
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
        
        login_code = data.get('loginCode', '').strip()
        password = data.get('password', '').strip()
        
        if not login_code or not password:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code and password are required"
            }), 400
        
        if len(login_code) != 4 or not login_code.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code must be exactly 4 digits"
            }), 400
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if employee exists with this login code
                cursor.execute(
                    """SELECT id, email, full_name, phone_number, login_code, password_hash, 
                       profile_picture, role, status, created_at 
                       FROM employees 
                       WHERE login_code = %s""",
                    (login_code,)
                )
                employee = cursor.fetchone()
                
                if not employee:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Invalid login code or password"
                    }), 401
                
                # Check password
                if not check_password_hash(employee['password_hash'], password):
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Invalid login code or password"
                    }), 401
                
                # Check if employee is active
                if employee['status'] != 'active':
                    status_message = "pending approval" if employee['status'] == 'pending_approval' else employee['status']
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": f"Your account is {status_message}. Please contact support for assistance."
                    }), 403
                
                # Generate JWT tokens (user_type='employee' for employees table)
                tokens = generate_tokens(employee['id'], employee['email'], employee['role'] or 'KWETU_EMPLOYEE', user_type='employee')
                
                return jsonify({
                    "success": True,
                    "data": {
                        "employee": {
                            "id": employee['id'],
                            "email": employee['email'],
                            "full_name": employee['full_name'],
                            "phone_number": employee['phone_number'],
                            "profile_picture": employee['profile_picture'],
                            "role": employee['role'] or 'KWETU_EMPLOYEE',
                            "status": employee['status']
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
            "error": f"Login error: {str(e)}"
        }), 500

@employee_auth_bp.route('/signup', methods=['POST'])
def employee_signup():
    """Employee signup with all required information"""
    try:
        # Get form data
        full_name = request.form.get('full_name', '').strip()
        email = request.form.get('email', '').strip()
        phone_number = request.form.get('phone_number', '').strip()
        login_code = request.form.get('login_code', '').strip()
        password = request.form.get('password', '').strip()
        
        # Validate required fields
        if not all([full_name, email, phone_number, login_code, password]):
            return jsonify({
                "success": False,
                "data": None,
                "error": "All required fields must be provided"
            }), 400
        
        # Validate login code
        if len(login_code) != 4 or not login_code.isdigit():
            return jsonify({
                "success": False,
                "data": None,
                "error": "Login code must be exactly 4 digits"
            }), 400
        
        # Validate password
        if len(password) < 6:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Password must be at least 6 characters long"
            }), 400
        
        # Get uploaded files
        profile_picture = request.files.get('profile_picture')
        id_document_front = request.files.get('id_document_front')
        id_document_back = request.files.get('id_document_back')
        
        if not profile_picture or not id_document_front or not id_document_back:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Profile picture and ID documents (front and back) are required"
            }), 400
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if email already exists
                cursor.execute(
                    "SELECT id FROM employees WHERE email = %s",
                    (email,)
                )
                if cursor.fetchone():
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Email already registered"
                    }), 400
                
                # Check if login code already exists
                cursor.execute(
                    "SELECT id FROM employees WHERE login_code = %s",
                    (login_code,)
                )
                if cursor.fetchone():
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Login code already taken. Please choose another."
                    }), 400
                
                # Save uploaded files
                profile_picture_path = save_uploaded_file(profile_picture, 'uploads/employees/profile_pictures')
                id_document_front_path = save_uploaded_file(id_document_front, 'uploads/employees/id_documents')
                id_document_back_path = save_uploaded_file(id_document_back, 'uploads/employees/id_documents')
                
                if not all([profile_picture_path, id_document_front_path, id_document_back_path]):
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Failed to upload files. Please ensure files are valid images."
                    }), 400
                
                # Hash password
                password_hash = generate_password_hash(password)
                
                # Insert employee record
                cursor.execute(
                    """INSERT INTO employees 
                       (full_name, email, phone_number, login_code, password_hash, 
                        profile_picture, id_document_front, id_document_back, 
                        role, status, created_at, updated_at)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                    (
                        full_name,
                        email,
                        phone_number,
                        login_code,
                        password_hash,
                        profile_picture_path,
                        id_document_front_path,
                        id_document_back_path,
                        'KWETU_EMPLOYEE',  # Default role
                        'pending_approval',  # Default status
                        datetime.now(),
                        datetime.now()
                    )
                )
                
                employee_id = cursor.lastrowid
                conn.commit()
                
                return jsonify({
                    "success": True,
                    "data": {
                        "message": "Account created successfully. Your account is pending approval.",
                        "employee_id": employee_id
                    },
                    "error": None
                }), 201
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error in employee signup: {str(e)}")
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error in employee signup: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Signup error: {str(e)}"
        }), 500

