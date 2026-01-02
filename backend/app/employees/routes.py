from flask import Blueprint, request, jsonify, current_app
from app.models.database import get_db_connection
from app.utils.jwt import verify_token

employees_bp = Blueprint('employees', __name__)

@employees_bp.route('/test', methods=['GET'])
def test_employees_route():
    """Test endpoint to verify employees routes are working"""
    return jsonify({
        "success": True,
        "data": {"message": "Employees routes are working"},
        "error": None
    }), 200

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

@employees_bp.route('/list', methods=['GET', 'OPTIONS'])
def list_employees():
    """Get list of all employees with pagination"""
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
        
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        status = request.args.get('status', None)  # Filter by status
        role = request.args.get('role', None)  # Filter by role
        search = request.args.get('search', None)  # Search term
        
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
                        # Exclude pending_approval status
                        where_conditions.append("status != 'pending_approval'")
                    else:
                        where_conditions.append("status = %s")
                        params.append(status)
                
                if role:
                    where_conditions.append("role = %s")
                    params.append(role)
                
                if search:
                    where_conditions.append("(full_name LIKE %s OR email LIKE %s OR phone_number LIKE %s OR login_code LIKE %s)")
                    search_term = f"%{search}%"
                    params.extend([search_term, search_term, search_term, search_term])
                
                where_clause = " WHERE " + " AND ".join(where_conditions) if where_conditions else ""
                
                # Get total count
                count_query = f"SELECT COUNT(*) as total FROM employees{where_clause}"
                cursor.execute(count_query, params)
                total = cursor.fetchone()['total']
                
                # Get employees
                query = f"""
                    SELECT id, full_name, email, phone_number, login_code, 
                           profile_picture, role, status, created_at, updated_at
                    FROM employees
                    {where_clause}
                    ORDER BY created_at DESC
                    LIMIT %s OFFSET %s
                """
                params.extend([per_page, offset])
                cursor.execute(query, params)
                employees = cursor.fetchall()
                
                # Calculate pagination info
                total_pages = (total + per_page - 1) // per_page
                
                return jsonify({
                    "success": True,
                    "data": {
                        "employees": employees,
                        "pagination": {
                            "page": page,
                            "per_page": per_page,
                            "total": total,
                            "total_pages": total_pages
                        }
                    },
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error fetching employees: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error fetching employees: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@employees_bp.route('/<int:employee_id>/approve', methods=['POST', 'OPTIONS'])
def approve_employee(employee_id):
    """Approve an employee and optionally update their role"""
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
        
        # Check if user has permission (Admin, Manager, Accounts, or IT Support)
        if user.get('role') not in ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT']:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, Accounts, or IT Support can approve employees."
            }), 403
        
        # Get request data
        if not request.is_json:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Content-Type must be application/json"
            }), 400
        
        data = request.get_json()
        new_role = data.get('role', None)  # Optional: update role
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if employee exists and is pending approval
                cursor.execute("""
                    SELECT id, status, role FROM employees WHERE id = %s
                """, (employee_id,))
                employee = cursor.fetchone()
                
                if not employee:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Employee not found"
                    }), 404
                
                if employee['status'] != 'pending_approval':
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": f"Employee is already {employee['status']}"
                    }), 400
                
                # Update employee status to active
                if new_role:
                    # Update both status and role
                    cursor.execute("""
                        UPDATE employees 
                        SET status = 'active', role = %s, updated_at = NOW()
                        WHERE id = %s
                    """, (new_role, employee_id))
                else:
                    # Only update status, keep existing role
                    cursor.execute("""
                        UPDATE employees 
                        SET status = 'active', updated_at = NOW()
                        WHERE id = %s
                    """, (employee_id,))
                
                conn.commit()
                
                # Get updated employee data
                cursor.execute("""
                    SELECT id, full_name, email, phone_number, login_code, 
                           profile_picture, role, status, created_at, updated_at
                    FROM employees
                    WHERE id = %s
                """, (employee_id,))
                updated_employee = cursor.fetchone()
                
                return jsonify({
                    "success": True,
                    "data": {"employee": updated_employee},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error approving employee: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error approving employee: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@employees_bp.route('/<int:employee_id>', methods=['GET'])
def get_employee_details(employee_id):
    """Get detailed information about a specific employee"""
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("""
                    SELECT id, full_name, email, phone_number, login_code, 
                           profile_picture, id_document_front, id_document_back,
                           role, status, created_at, updated_at
                    FROM employees
                    WHERE id = %s
                """, (employee_id,))
                employee = cursor.fetchone()
                
                if not employee:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Employee not found"
                    }), 404
                
                return jsonify({
                    "success": True,
                    "data": {"employee": employee},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error fetching employee: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error fetching employee: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@employees_bp.route('/<int:employee_id>', methods=['PUT', 'OPTIONS'])
def update_employee(employee_id):
    """Update employee details"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'PUT, OPTIONS')
        return response, 200
    
    # PUT method - Update employee
    try:
        # Verify authentication
        user = require_auth()
        if not user:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Authentication required"
            }), 401
        
        # Check if user has permission
        if user.get('role') not in ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT']:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, Accounts, or IT Support can update employees."
            }), 403
        
        if not request.is_json:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Content-Type must be application/json"
            }), 400
        
        data = request.get_json()
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if employee exists
                cursor.execute("SELECT id FROM employees WHERE id = %s", (employee_id,))
                if not cursor.fetchone():
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Employee not found"
                    }), 404
                
                # Build update query dynamically
                update_fields = []
                params = []
                
                if 'full_name' in data:
                    update_fields.append("full_name = %s")
                    params.append(data['full_name'])
                
                if 'email' in data:
                    update_fields.append("email = %s")
                    params.append(data['email'])
                
                if 'phone_number' in data:
                    update_fields.append("phone_number = %s")
                    params.append(data['phone_number'])
                
                if 'login_code' in data:
                    update_fields.append("login_code = %s")
                    params.append(data['login_code'])
                
                if 'role' in data:
                    update_fields.append("role = %s")
                    params.append(data['role'])
                
                if 'password' in data and data['password']:
                    from werkzeug.security import generate_password_hash
                    update_fields.append("password_hash = %s")
                    params.append(generate_password_hash(data['password']))
                
                if not update_fields:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "No fields to update"
                    }), 400
                
                update_fields.append("updated_at = NOW()")
                params.append(employee_id)
                
                query = f"UPDATE employees SET {', '.join(update_fields)} WHERE id = %s"
                cursor.execute(query, params)
                conn.commit()
                
                # Get updated employee
                cursor.execute("""
                    SELECT id, full_name, email, phone_number, login_code, 
                           profile_picture, id_document_front, id_document_back,
                           role, status, created_at, updated_at
                    FROM employees
                    WHERE id = %s
                """, (employee_id,))
                updated_employee = cursor.fetchone()
                
                return jsonify({
                    "success": True,
                    "data": {"employee": updated_employee},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error updating employee: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error updating employee: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@employees_bp.route('/<int:employee_id>/suspend', methods=['POST', 'OPTIONS'])
def toggle_suspend_employee(employee_id):
    """Suspend or unsuspend an employee"""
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
        
        # Check if user has permission
        if user.get('role') not in ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT']:
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin, Manager, Accounts, or IT Support can suspend employees."
            }), 403
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Get current status
                cursor.execute("SELECT id, status FROM employees WHERE id = %s", (employee_id,))
                employee = cursor.fetchone()
                
                if not employee:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Employee not found"
                    }), 404
                
                # Toggle status
                new_status = 'suspended' if employee['status'] != 'suspended' else 'active'
                
                cursor.execute("""
                    UPDATE employees 
                    SET status = %s, updated_at = NOW()
                    WHERE id = %s
                """, (new_status, employee_id))
                
                conn.commit()
                
                # Get updated employee
                cursor.execute("""
                    SELECT id, full_name, email, phone_number, login_code, 
                           profile_picture, role, status, created_at, updated_at
                    FROM employees
                    WHERE id = %s
                """, (employee_id,))
                updated_employee = cursor.fetchone()
                
                return jsonify({
                    "success": True,
                    "data": {"employee": updated_employee},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error suspending employee: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error suspending employee: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

@employees_bp.route('/<int:employee_id>', methods=['DELETE', 'OPTIONS'])
def delete_employee(employee_id):
    """Delete an employee"""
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
        
        # Check if user has permission (only Admin)
        if user.get('role') != 'KWETU_ADMIN':
            return jsonify({
                "success": False,
                "data": None,
                "error": "Permission denied. Only Admin can delete employees."
            }), 403
        
        conn = get_db_connection()
        try:
            with conn.cursor() as cursor:
                # Check if employee exists
                cursor.execute("SELECT id, full_name FROM employees WHERE id = %s", (employee_id,))
                employee = cursor.fetchone()
                
                if not employee:
                    return jsonify({
                        "success": False,
                        "data": None,
                        "error": "Employee not found"
                    }), 404
                
                # Delete employee
                cursor.execute("DELETE FROM employees WHERE id = %s", (employee_id,))
                conn.commit()
                
                return jsonify({
                    "success": True,
                    "data": {"message": f"Employee {employee['full_name']} deleted successfully"},
                    "error": None
                }), 200
                
        except Exception as e:
            conn.rollback()
            current_app.logger.error(f"Database error deleting employee: {str(e)}", exc_info=True)
            return jsonify({
                "success": False,
                "data": None,
                "error": f"Database error: {str(e)}"
            }), 500
        finally:
            conn.close()
            
    except Exception as e:
        current_app.logger.error(f"Error deleting employee: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "data": None,
            "error": f"Error: {str(e)}"
        }), 500

