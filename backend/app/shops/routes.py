from flask import Blueprint, request, jsonify, current_app
from app.models.database import get_db_connection
from app.utils.jwt import verify_token
from werkzeug.security import generate_password_hash
from werkzeug.utils import secure_filename
import os
import uuid

shops_bp = Blueprint('shops', __name__)

def require_auth():
    """Helper function to verify JWT token"""
    token = request.headers.get('Authorization')
    if not token:
        current_app.logger.warning("No Authorization header found")
        return None
    
    # Remove 'Bearer ' prefix if present
    if token.startswith('Bearer '):
        token = token[7:]
    
    if not token or token.strip() == '':
        current_app.logger.warning("Empty token after removing Bearer prefix")
        return None
    
    try:
        decoded = verify_token(token)
        if decoded:
            current_app.logger.info(f"Token verified successfully for user: {decoded.get('email', 'unknown')}")
        else:
            current_app.logger.warning("Token verification returned None")
        return decoded
    except Exception as e:
        current_app.logger.error(f"Token verification error: {str(e)}")
        import traceback
        current_app.logger.error(traceback.format_exc())
        return None

@shops_bp.route('/test', methods=['GET'])
def test_shops_route():
    """Test endpoint to verify shops routes are working"""
    return jsonify({
        "success": True,
        "data": {"message": "Shops routes are working"},
        "error": None
    }), 200

@shops_bp.route('/list', methods=['GET', 'OPTIONS'])
def list_shops():
    """List all shops with pagination and filtering"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'GET, OPTIONS')
        return response, 200
    
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        # Check permissions
        allowed_roles = ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_IT_SUPPORT', 'KWETU_SALES', 'KWETU_CUSTOMERCARE']
        if user.get('role') not in allowed_roles:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, IT Support, Sales, or Customer Care can access shop management."
            }), 403
        
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        status = request.args.get('status', '')
        category = request.args.get('category', '')
        search = request.args.get('search', '')
        
        # Calculate offset
        offset = (page - 1) * per_page
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Build WHERE clause
                where_conditions = []
                params = []
                
                if status:
                    if status == 'not_pending':
                        # Filter out pending_approval shops
                        where_conditions.append("status != %s")
                        params.append('pending_approval')
                    else:
                        where_conditions.append("status = %s")
                        params.append(status)
                
                if category:
                    where_conditions.append("category LIKE %s")
                    params.append(f"%{category}%")
                
                if search:
                    where_conditions.append("(shop_name LIKE %s OR email LIKE %s OR phone_number LIKE %s OR login_code LIKE %s)")
                    search_param = f"%{search}%"
                    params.extend([search_param, search_param, search_param, search_param])
                
                where_clause = " WHERE " + " AND ".join(where_conditions) if where_conditions else ""
                
                # Get total count
                count_query = f"SELECT COUNT(*) as total FROM shops{where_clause}"
                cursor.execute(count_query, params)
                total = cursor.fetchone()['total']
                
                # Get shops
                query = f"""
                    SELECT id, shop_name, category, email, phone_number, login_code,
                           profile_image, business_registration_document, location_name,
                           longitude, latitude, status, created_at, updated_at
                    FROM shops
                    {where_clause}
                    ORDER BY created_at DESC
                    LIMIT %s OFFSET %s
                """
                params.extend([per_page, offset])
                cursor.execute(query, params)
                shops = cursor.fetchall()
                
                # Convert to list of dicts
                shops_list = []
                for shop in shops:
                    shop_dict = {
                        'id': shop['id'],
                        'shop_name': shop['shop_name'],
                        'category': shop['category'],
                        'email': shop['email'],
                        'phone_number': shop['phone_number'],
                        'login_code': shop['login_code'],
                        'profile_image': shop['profile_image'],
                        'business_registration_document': shop['business_registration_document'],
                        'location_name': shop['location_name'],
                        'longitude': float(shop['longitude']) if shop['longitude'] else None,
                        'latitude': float(shop['latitude']) if shop['latitude'] else None,
                        'status': shop['status'],
                        'created_at': shop['created_at'].isoformat() if shop['created_at'] else None,
                        'updated_at': shop['updated_at'].isoformat() if shop['updated_at'] else None,
                    }
                    shops_list.append(shop_dict)
                
                total_pages = (total + per_page - 1) // per_page
                
                return jsonify({
                    "success": True,
                    "data": {
                        "shops": shops_list,
                        "total": total,
                        "page": page,
                        "per_page": per_page,
                        "total_pages": total_pages
                    },
                    "error": None
                }), 200
        except Exception as e:
            current_app.logger.error(f"Database error in list_shops: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
    except Exception as e:
        current_app.logger.error(f"Error in list_shops: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Internal server error: {str(e)}"
        }), 500

@shops_bp.route('/<int:shop_id>/approve', methods=['POST', 'OPTIONS'])
def approve_shop(shop_id):
    """Approve a shop (change status from pending_approval to active)"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'POST, OPTIONS')
        return response, 200
    
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        # Check permissions
        allowed_roles = ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_IT_SUPPORT', 'KWETU_SALES', 'KWETU_CUSTOMERCARE']
        if user.get('role') not in allowed_roles:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, IT Support, Sales, or Customer Care can approve shops."
            }), 403
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if shop exists and get current status
                cursor.execute("""
                    SELECT id, status, shop_name FROM shops WHERE id = %s
                """, (shop_id,))
                shop = cursor.fetchone()
                
                if not shop:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Shop not found"
                    }), 404
                
                if shop['status'] != 'pending_approval':
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": f"Shop is already {shop['status']}"
                    }), 400
                
                # Update shop status to active
                cursor.execute("""
                    UPDATE shops 
                    SET status = 'active', updated_at = NOW()
                    WHERE id = %s
                """, (shop_id,))
                
                conn.commit()
                
                # Get updated shop data
                cursor.execute("""
                    SELECT id, shop_name, category, email, phone_number, login_code,
                           profile_image, business_registration_document, location_name,
                           longitude, latitude, status, created_at, updated_at
                    FROM shops
                    WHERE id = %s
                """, (shop_id,))
                updated_shop = cursor.fetchone()
                
                shop_dict = {
                    'id': updated_shop['id'],
                    'shop_name': updated_shop['shop_name'],
                    'category': updated_shop['category'],
                    'email': updated_shop['email'],
                    'phone_number': updated_shop['phone_number'],
                    'login_code': updated_shop['login_code'],
                    'profile_image': updated_shop['profile_image'],
                    'business_registration_document': updated_shop['business_registration_document'],
                    'location_name': updated_shop['location_name'],
                    'longitude': float(updated_shop['longitude']) if updated_shop['longitude'] else None,
                    'latitude': float(updated_shop['latitude']) if updated_shop['latitude'] else None,
                    'status': updated_shop['status'],
                    'created_at': updated_shop['created_at'].isoformat() if updated_shop['created_at'] else None,
                    'updated_at': updated_shop['updated_at'].isoformat() if updated_shop['updated_at'] else None,
                }
                
                return jsonify({
                    "success": True,
                    "data": {"shop": shop_dict},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error approving shop: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error approving shop: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@shops_bp.route('/<int:shop_id>', methods=['PUT', 'OPTIONS'])
def update_shop(shop_id):
    """Update shop details including password and location"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'PUT, OPTIONS')
        return response, 200
    
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        # Check permissions
        allowed_roles = ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_IT_SUPPORT', 'KWETU_SALES', 'KWETU_CUSTOMERCARE']
        if user.get('role') not in allowed_roles:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, IT Support, Sales, or Customer Care can update shops."
            }), 403
        
        # Handle both JSON and FormData
        if request.is_json:
            data = request.get_json()
            profile_image_file = None
        else:
            # Handle FormData
            data = {}
            if request.form.get('shop_name'):
                data['shop_name'] = request.form.get('shop_name')
            if request.form.get('category'):
                data['category'] = request.form.get('category')
            if request.form.get('email'):
                data['email'] = request.form.get('email')
            if request.form.get('phone_number'):
                data['phone_number'] = request.form.get('phone_number')
            if request.form.get('login_code'):
                data['login_code'] = request.form.get('login_code')
            if request.form.get('password'):
                data['password'] = request.form.get('password')
            if request.form.get('location_name'):
                data['location_name'] = request.form.get('location_name')
            if request.form.get('longitude'):
                data['longitude'] = request.form.get('longitude')
            if request.form.get('latitude'):
                data['latitude'] = request.form.get('latitude')
            
            # Handle file upload
            profile_image_file = None
            if 'profileImage' in request.files:
                profile_image_file = request.files['profileImage']
                if profile_image_file and profile_image_file.filename:
                    # File will be saved later
                    pass
                else:
                    profile_image_file = None
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if shop exists
                cursor.execute("""
                    SELECT id, shop_name, status FROM shops WHERE id = %s
                """, (shop_id,))
                shop = cursor.fetchone()
                
                if not shop:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Shop not found"
                    }), 404
                
                # Build update query dynamically based on provided fields
                update_fields = []
                params = []
                
                if 'shop_name' in data:
                    update_fields.append("shop_name = %s")
                    params.append(data['shop_name'])
                
                if 'category' in data:
                    update_fields.append("category = %s")
                    params.append(data['category'])
                
                if 'email' in data:
                    # Check if email is already taken by another shop
                    cursor.execute("SELECT id FROM shops WHERE email = %s AND id != %s", (data['email'], shop_id))
                    if cursor.fetchone():
                        return jsonify({
                            "success": False,
                            "data": None,
                            "error": "Email already registered to another shop"
                        }), 400
                    update_fields.append("email = %s")
                    params.append(data['email'])
                
                if 'phone_number' in data:
                    update_fields.append("phone_number = %s")
                    params.append(data['phone_number'])
                
                if 'login_code' in data:
                    # Check if login_code is already taken by another shop
                    cursor.execute("SELECT id FROM shops WHERE login_code = %s AND id != %s", (data['login_code'], shop_id))
                    if cursor.fetchone():
                        return jsonify({
                            "success": False,
                            "data": None,
                            "error": "Login code already registered to another shop"
                        }), 400
                    update_fields.append("login_code = %s")
                    params.append(data['login_code'])
                
                if 'password' in data and data['password']:
                    update_fields.append("password_hash = %s")
                    params.append(generate_password_hash(data['password']))
                
                if 'location_name' in data:
                    update_fields.append("location_name = %s")
                    params.append(data['location_name'])
                
                if 'longitude' in data:
                    update_fields.append("longitude = %s")
                    params.append(float(data['longitude']) if data['longitude'] else None)
                
                if 'latitude' in data:
                    update_fields.append("latitude = %s")
                    params.append(float(data['latitude']) if data['latitude'] else None)
                
                # Handle profile image upload
                if profile_image_file and profile_image_file.filename:
                    # Save uploaded file
                    def allowed_file(filename):
                        ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
                        return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS
                    
                    def save_uploaded_file(file, subfolder):
                        if not file or file.filename == '':
                            return None
                        if not allowed_file(file.filename):
                            return None
                        backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
                        uploads_dir = os.path.join(backend_dir, 'uploads', subfolder)
                        os.makedirs(uploads_dir, exist_ok=True)
                        file_ext = file.filename.rsplit('.', 1)[1].lower()
                        unique_filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
                        file_path = os.path.join(uploads_dir, unique_filename)
                        file.save(file_path)
                        return f"uploads/{subfolder}/{unique_filename}"
                    
                    profile_image_path = save_uploaded_file(profile_image_file, 'shops/profile_images')
                    if profile_image_path:
                        update_fields.append("profile_image = %s")
                        params.append(profile_image_path)
                elif 'profile_image' in data:
                    update_fields.append("profile_image = %s")
                    params.append(data['profile_image'])
                
                if 'business_registration_document' in data:
                    update_fields.append("business_registration_document = %s")
                    params.append(data['business_registration_document'])
                
                if not update_fields:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "No fields to update"
                    }), 400
                
                # Add updated_at
                update_fields.append("updated_at = NOW()")
                
                # Execute update
                params.append(shop_id)
                update_query = f"UPDATE shops SET {', '.join(update_fields)} WHERE id = %s"
                cursor.execute(update_query, params)
                conn.commit()
                
                # Get updated shop data
                cursor.execute("""
                    SELECT id, shop_name, category, email, phone_number, login_code,
                           profile_image, business_registration_document, location_name,
                           longitude, latitude, status, created_at, updated_at
                    FROM shops
                    WHERE id = %s
                """, (shop_id,))
                updated_shop = cursor.fetchone()
                
                shop_dict = {
                    'id': updated_shop['id'],
                    'shop_name': updated_shop['shop_name'],
                    'category': updated_shop['category'],
                    'email': updated_shop['email'],
                    'phone_number': updated_shop['phone_number'],
                    'login_code': updated_shop['login_code'],
                    'profile_image': updated_shop['profile_image'],
                    'business_registration_document': updated_shop['business_registration_document'],
                    'location_name': updated_shop['location_name'],
                    'longitude': float(updated_shop['longitude']) if updated_shop['longitude'] else None,
                    'latitude': float(updated_shop['latitude']) if updated_shop['latitude'] else None,
                    'status': updated_shop['status'],
                    'created_at': updated_shop['created_at'].isoformat() if updated_shop['created_at'] else None,
                    'updated_at': updated_shop['updated_at'].isoformat() if updated_shop['updated_at'] else None,
                }
                
                return jsonify({
                    "success": True,
                    "data": {"shop": shop_dict},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error updating shop: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error updating shop: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@shops_bp.route('/<int:shop_id>/toggle-status', methods=['POST', 'OPTIONS'])
def toggle_shop_status(shop_id):
    """Toggle shop status between active and suspended"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'POST, OPTIONS')
        return response, 200
    
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        # Check permissions
        allowed_roles = ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_IT_SUPPORT', 'KWETU_SALES', 'KWETU_CUSTOMERCARE']
        if user.get('role') not in allowed_roles:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, IT Support, Sales, or Customer Care can toggle shop status."
            }), 403
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if shop exists and get current status
                cursor.execute("""
                    SELECT id, status, shop_name FROM shops WHERE id = %s
                """, (shop_id,))
                shop = cursor.fetchone()
                
                if not shop:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Shop not found"
                    }), 404
                
                current_status = shop['status']
                
                # Toggle between active and suspended
                if current_status == 'active':
                    new_status = 'suspended'
                elif current_status == 'suspended':
                    new_status = 'active'
                else:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": f"Cannot toggle status for shop with status '{current_status}'. Only active or suspended shops can be toggled."
                    }), 400
                
                # Update shop status
                cursor.execute("""
                    UPDATE shops 
                    SET status = %s, updated_at = NOW()
                    WHERE id = %s
                """, (new_status, shop_id))
                
                conn.commit()
                
                # Get updated shop data
                cursor.execute("""
                    SELECT id, shop_name, category, email, phone_number, login_code,
                           profile_image, business_registration_document, location_name,
                           longitude, latitude, status, created_at, updated_at
                    FROM shops
                    WHERE id = %s
                """, (shop_id,))
                updated_shop = cursor.fetchone()
                
                shop_dict = {
                    'id': updated_shop['id'],
                    'shop_name': updated_shop['shop_name'],
                    'category': updated_shop['category'],
                    'email': updated_shop['email'],
                    'phone_number': updated_shop['phone_number'],
                    'login_code': updated_shop['login_code'],
                    'profile_image': updated_shop['profile_image'],
                    'business_registration_document': updated_shop['business_registration_document'],
                    'location_name': updated_shop['location_name'],
                    'longitude': float(updated_shop['longitude']) if updated_shop['longitude'] else None,
                    'latitude': float(updated_shop['latitude']) if updated_shop['latitude'] else None,
                    'status': updated_shop['status'],
                    'created_at': updated_shop['created_at'].isoformat() if updated_shop['created_at'] else None,
                    'updated_at': updated_shop['updated_at'].isoformat() if updated_shop['updated_at'] else None,
                }
                
                return jsonify({
                    "success": True,
                    "data": {"shop": shop_dict},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error toggling shop status: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error toggling shop status: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@shops_bp.route('/<int:shop_id>', methods=['DELETE', 'OPTIONS'])
def delete_shop(shop_id):
    """Delete a shop from the system"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'DELETE, OPTIONS')
        return response, 200
    
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        # Check permissions - only admins and managers can delete
        allowed_roles = ['KWETU_ADMIN', 'KWETU_MANAGER']
        if user.get('role') not in allowed_roles:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin or Manager can delete shops."
            }), 403
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if shop exists
                cursor.execute("""
                    SELECT id, shop_name FROM shops WHERE id = %s
                """, (shop_id,))
                shop = cursor.fetchone()
                
                if not shop:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Shop not found"
                    }), 404
                
                # Delete shop
                cursor.execute("DELETE FROM shops WHERE id = %s", (shop_id,))
                conn.commit()
                
                return jsonify({
                    "success": True,
                    "data": {"message": f"Shop '{shop['shop_name']}' deleted successfully"},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error deleting shop: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error deleting shop: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

