"""Alternative startup script that ensures Flask starts properly"""
from app import create_app
from app.config import Config
import os
import sys
import subprocess
import threading
import signal
import time
import socket
from dotenv import load_dotenv

load_dotenv()

app = create_app(Config)

# Global variable to store frontend process
frontend_process = None
flask_ready_event = threading.Event()

def run_flask():
    """Run Flask development server"""
    print("\n" + "=" * 50)
    print("Flask Backend Server Starting...")
    print("=" * 50)
    
    # Verify routes are registered
    with app.app_context():
        employee_routes = [rule for rule in app.url_map.iter_rules() if 'employee' in rule.rule]
        print(f"[OK] Found {len(employee_routes)} employee routes registered")
        for rule in employee_routes:
            methods = ', '.join([m for m in rule.methods if m not in ['HEAD', 'OPTIONS']])
            print(f"  Route: {rule.rule} [{methods}]")
    
    try:
        print("[INFO] Starting Flask server on http://0.0.0.0:5000...")
        # Signal that Flask is starting
        flask_ready_event.set()
        app.run(debug=True, host='0.0.0.0', port=5000, use_reloader=True, threaded=True)
    except OSError as e:
        if "Address already in use" in str(e) or "address is already in use" in str(e).lower():
            print(f"[ERROR] Port 5000 is already in use!")
            print(f"[INFO] Another process might be using port 5000.")
            print(f"[INFO] Try: netstat -ano | findstr :5000 (Windows) to find the process")
        else:
            print(f"[ERROR] Flask server failed to start: {str(e)}")
        import traceback
        traceback.print_exc()
    except Exception as e:
        print(f"[ERROR] Flask server failed to start: {str(e)}")
        import traceback
        traceback.print_exc()

def run_frontend():
    """Run Next.js development server"""
    global frontend_process
    
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(backend_dir)
    frontend_dir = os.path.join(project_root, 'frontend')
    
    if not os.path.exists(frontend_dir):
        print(f"[ERROR] Frontend directory not found at {frontend_dir}")
        return
    
    node_modules_path = os.path.join(frontend_dir, 'node_modules')
    if not os.path.exists(node_modules_path):
        print("[INFO] Installing frontend dependencies...")
        subprocess.run(['npm', 'install'], cwd=frontend_dir, shell=os.name == 'nt')
    
    print("[INFO] Starting Next.js frontend server...")
    print("[INFO] Frontend will be available at http://localhost:3000")
    
    try:
        if os.name == 'nt':
            frontend_process = subprocess.Popen(
                ['npm', 'run', 'dev'],
                cwd=frontend_dir,
                shell=True
            )
        else:
            frontend_process = subprocess.Popen(
                ['npm', 'run', 'dev'],
                cwd=frontend_dir
            )
        frontend_process.wait()
    except Exception as e:
        print(f"[ERROR] Failed to start Next.js: {str(e)}")
        import traceback
        traceback.print_exc()

def signal_handler(sig, frame):
    """Handle Ctrl+C gracefully"""
    print("\n[INFO] Shutting down servers...")
    global frontend_process
    if frontend_process:
        try:
            if os.name == 'nt':  # Windows
                # Use taskkill to terminate process tree
                try:
                    subprocess.run(
                        ['taskkill', '/F', '/T', '/PID', str(frontend_process.pid)],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        timeout=3,
                        check=False
                    )
                except Exception:
                    pass
            else:  # Unix/Linux/Mac
                frontend_process.terminate()
                try:
                    frontend_process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    frontend_process.kill()
        except Exception as e:
            print(f"[ERROR] Error stopping frontend: {e}")
    # Force exit to ensure cleanup
    os._exit(0)

def check_port(host, port, timeout=1):
    """Check if a port is open"""
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(timeout)
        result = sock.connect_ex((host, port))
        sock.close()
        return result == 0
    except Exception:
        return False

if __name__ == '__main__':
    # Register signal handlers
    signal.signal(signal.SIGINT, signal_handler)
    if hasattr(signal, 'SIGTERM'):
        signal.signal(signal.SIGTERM, signal_handler)
    
    print("=" * 60)
    print("Starting Meru Logistics Development Servers")
    print("=" * 60)
    print("Backend (Flask): http://localhost:5000")
    print("Frontend (Next.js): http://localhost:3000")
    print("=" * 60)
    print("Press Ctrl+C to stop both servers")
    print("=" * 60)
    
    # Check if port 5000 is already in use
    if check_port('localhost', 5000):
        print("[WARNING] Port 5000 is already in use!")
        print("[INFO] Another Flask instance might be running.")
        print("[INFO] Please stop it first or change the port.")
        response = input("Continue anyway? (y/n): ")
        if response.lower() != 'y':
            sys.exit(1)
    
    # Start Flask in a separate thread
    print("\n[INFO] Starting Flask backend server...")
    flask_thread = threading.Thread(target=run_flask, daemon=False, name="FlaskServer")
    flask_thread.start()
    
    # Wait for Flask to signal it's starting
    flask_ready_event.wait(timeout=2)
    
    # Wait for Flask to actually start listening
    print("[INFO] Waiting for Flask to start listening on port 5000...")
    flask_started = False
    for i in range(15):
        if check_port('localhost', 5000):
            print(f"[OK] Flask is listening on port 5000 (after {i+1}s)")
            flask_started = True
            break
        time.sleep(1)
        if i % 3 == 0:
            print(f"[INFO] Still waiting... ({i+1}/15)")
    
    if not flask_started:
        print("[ERROR] Flask failed to start listening on port 5000!")
        print("[INFO] Check the error messages above for details.")
        print("[INFO] You may need to start Flask separately: python backend/start_server.py")
        sys.exit(1)
    
    # Start Next.js
    print("\n[INFO] Flask is ready. Starting Next.js frontend...")
    try:
        run_frontend()
    except KeyboardInterrupt:
        signal_handler(None, None)

