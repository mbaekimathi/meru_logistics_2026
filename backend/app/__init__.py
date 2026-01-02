from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from app.config import Config
import os

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Validate database name on startup
    config_class.validate_db_name()
    
    # Enable CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # Initialize database and tables on app startup
    with app.app_context():
        try:
            from app.models.db_init import initialize_database
            initialize_database()
        except Exception as e:
            print(f"[WARNING] Database initialization skipped: {str(e)}")
            print("[INFO] This is normal if database connection fails. Tables will be created on first use.")
    
    # Register blueprints
    try:
        from app.auth.routes import auth_bp
        app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
        print("[OK] Auth blueprint registered successfully")
    except Exception as e:
        print(f"[ERROR] Error registering auth blueprint: {str(e)}")
        import traceback
        traceback.print_exc()
    
    try:
        from app.auth.employee_routes import employee_auth_bp
        app.register_blueprint(employee_auth_bp, url_prefix='/api/v1/auth/employee')
        print("[OK] Employee auth blueprint registered successfully")
        # Print registered routes for debugging
        employee_routes = [rule for rule in app.url_map.iter_rules() if 'employee' in rule.rule]
        for rule in employee_routes:
            print(f"  Route: {rule.rule} [{', '.join(rule.methods)}]")
    except Exception as e:
        print(f"[ERROR] Error registering employee auth blueprint: {str(e)}")
        import traceback
        traceback.print_exc()
    
    try:
        from app.employees.routes import employees_bp
        app.register_blueprint(employees_bp, url_prefix='/api/v1/employees')
        print("[OK] Employees blueprint registered successfully")
        # Print registered routes for debugging
        employees_routes = [rule for rule in app.url_map.iter_rules() if 'employees' in rule.rule]
        for rule in employees_routes:
            print(f"  Route: {rule.rule} [{', '.join(rule.methods)}]")
    except Exception as e:
        print(f"[ERROR] Error registering employees blueprint: {str(e)}")
        import traceback
        traceback.print_exc()
    
    try:
        from app.auth.shop_routes import shop_auth_bp
        app.register_blueprint(shop_auth_bp, url_prefix='/api/v1/auth/shop')
        print("[OK] Shop auth blueprint registered successfully")
        # Print registered routes for debugging
        shop_routes = [rule for rule in app.url_map.iter_rules() if 'shop' in rule.rule]
        for rule in shop_routes:
            print(f"  Route: {rule.rule} [{', '.join(rule.methods)}]")
    except Exception as e:
        print(f"[ERROR] Error registering shop auth blueprint: {str(e)}")
        import traceback
        traceback.print_exc()
    
    try:
        from app.shops.routes import shops_bp
        app.register_blueprint(shops_bp, url_prefix='/api/v1/shops')
        print("[OK] Shops blueprint registered successfully")
        # Print registered routes for debugging
        shops_routes = [rule for rule in app.url_map.iter_rules() if 'shops' in rule.rule]
        for rule in shops_routes:
            print(f"  Route: {rule.rule} [{', '.join(rule.methods)}]")
    except Exception as e:
        print(f"[ERROR] Error registering shops blueprint: {str(e)}")
        import traceback
        traceback.print_exc()
        
        # from app.orders.routes import orders_bp
        # from app.riders.routes import riders_bp
        # from app.fleet.routes import fleet_bp
        # from app.payments.routes import payments_bp
        # from app.dashboard.routes import dashboard_bp
        # from app.admin.routes import admin_bp
        # app.register_blueprint(orders_bp, url_prefix='/api/v1/orders')
        # app.register_blueprint(riders_bp, url_prefix='/api/v1/riders')
        # app.register_blueprint(fleet_bp, url_prefix='/api/v1/fleet')
        # app.register_blueprint(payments_bp, url_prefix='/api/v1/payments')
        # app.register_blueprint(dashboard_bp, url_prefix='/api/v1/dashboard')
        # app.register_blueprint(admin_bp, url_prefix='/api/v1/admin')
    
    @app.route('/api/v1/health', methods=['GET'])
    def health_check():
        return jsonify({
            "success": True,
            "data": {"status": "healthy"},
            "error": None
        })
    
    # Error handlers to ensure JSON responses
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            "success": False,
            "data": None,
            "error": "Endpoint not found"
        }), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({
            "success": False,
            "data": None,
            "error": "Internal server error"
        }), 500
    
    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({
            "success": False,
            "data": None,
            "error": "Method not allowed"
        }), 405
    
    # Serve uploaded files (profile pictures, ID documents, etc.)
    @app.route('/uploads/<path:filename>')
    def serve_upload(filename):
        """Serve uploaded files"""
        try:
            # Get the uploads directory (one level up from app directory)
            # app.root_path is typically backend/app/
            # So we go up one level to backend/, then to uploads/
            backend_dir = os.path.dirname(app.root_path)
            uploads_dir = os.path.join(backend_dir, 'uploads')
            uploads_dir = os.path.abspath(uploads_dir)
            
            # The filename parameter may already include "uploads/" prefix from the database path
            # Remove it if present to avoid double "uploads/" in the path
            clean_filename = filename
            if clean_filename.startswith('uploads/'):
                clean_filename = clean_filename[8:]  # Remove "uploads/" prefix
            
            # Construct full file path
            file_path = os.path.join(uploads_dir, clean_filename)
            file_path = os.path.abspath(file_path)
            
            # Security check: ensure the requested file is within the uploads directory
            if not file_path.startswith(os.path.abspath(uploads_dir)):
                return jsonify({
                    "success": False,
                    "data": None,
                    "error": "Invalid file path"
                }), 403
            
            # Check if file exists
            if not os.path.exists(file_path) or not os.path.isfile(file_path):
                return jsonify({
                    "success": False,
                    "data": None,
                    "error": "File not found"
                }), 404
            
            # Get directory and filename for send_from_directory
            directory = os.path.dirname(file_path)
            filename_only = os.path.basename(file_path)
            
            return send_from_directory(directory, filename_only)
        except Exception as e:
            current_app.logger.error(f"Error serving file: {str(e)}")
            import traceback
            traceback.print_exc()
            return jsonify({
                "success": False,
                "data": None,
                "error": "Error serving file"
            }), 500
    
    return app

