from app import create_app
from app.config import Config
import os
import sys
import subprocess
import threading
import signal
import time
import socket
import atexit
from dotenv import load_dotenv

load_dotenv()

app = create_app(Config)

# Global variables to store processes and threads
frontend_process = None
shutdown_event = threading.Event()
_is_shutting_down = False

def custom_excepthook(exc_type, exc_value, exc_traceback):
    """Custom exception handler to suppress harmless Windows socket errors during shutdown"""
    global _is_shutting_down
    
    # Suppress Windows socket error (WinError 10038) during shutdown
    # This error occurs when Flask's server thread is interrupted on Windows
    # and is harmless - the server is shutting down anyway
    if _is_shutting_down and os.name == 'nt':
        if exc_type == OSError and '10038' in str(exc_value):
            # Suppress this harmless error during shutdown
            return
        # Also check for the error in the traceback message
        if exc_type == OSError and any('10038' in str(arg) for arg in [exc_value]):
            return
    
    # For all other exceptions, use the default handler
    sys.__excepthook__(exc_type, exc_value, exc_traceback)

def custom_threading_excepthook(args):
    """Custom exception handler for threads to suppress harmless Windows socket errors"""
    global _is_shutting_down
    
    # Suppress Windows socket error (WinError 10038) during shutdown in threads
    if _is_shutting_down and os.name == 'nt':
        exc_type = args.exc_type
        exc_value = args.exc_value
        if exc_type == OSError and '10038' in str(exc_value):
            # Suppress this harmless error during shutdown
            return
    
    # For all other exceptions, print them using the default exception handler
    # threading.excepthook was added in Python 3.8
    # If not set, Python will print to stderr by default
    sys.__excepthook__(args.exc_type, args.exc_value, args.exc_traceback)

# Install custom exception handlers
sys.excepthook = custom_excepthook
# threading.excepthook is available in Python 3.8+
if hasattr(threading, 'excepthook'):
    threading.excepthook = custom_threading_excepthook

def run_flask():
    """Run Flask development server"""
    global flask_process
    print("\n" + "=" * 50)
    print("Flask Backend Server Starting...")
    print("=" * 50)
    print("[INFO] Flask will be available at http://localhost:5000")
    print("[INFO] Testing routes registration...")
    
    # Verify routes are registered
    with app.app_context():
        employee_routes = [rule for rule in app.url_map.iter_rules() if 'employee' in rule.rule]
        if employee_routes:
            print(f"[OK] Found {len(employee_routes)} employee routes registered")
        else:
            print("[WARNING] No employee routes found!")
    
    try:
        print("[INFO] Starting Flask server...")
        # IMPORTANT: When use_reloader=True, Flask's reloader needs to set signal handlers
        # Signal handlers can ONLY be set in the main thread, so we must run Flask
        # in the main thread when reloader is enabled. The reloader will handle
        # file watching and auto-restart automatically.
        # 
        # Note: On Windows, use_reloader=True may cause a harmless socket error during shutdown
        # (WinError 10038) when the server thread is interrupted. This is a known Werkzeug
        # limitation on Windows and doesn't affect functionality.
        app.run(debug=True, host='0.0.0.0', port=5000, use_reloader=True, threaded=True)
    except KeyboardInterrupt:
        print("\n[INFO] Flask server interrupted by user")
        shutdown_event.set()
    except OSError as e:
        # Suppress Windows socket errors during shutdown (WinError 10038)
        # These are harmless and occur when the server is shutting down
        if os.name == 'nt' and '10038' in str(e):
            # This is a harmless shutdown error on Windows, ignore it
            shutdown_event.set()
            return
        if "Address already in use" in str(e) or "address is already in use" in str(e).lower():
            print(f"[ERROR] Port 5000 is already in use. Another process might be running.")
            print(f"[INFO] Try stopping other processes on port 5000 or change the port.")
        else:
            print(f"[ERROR] Flask server failed to start: {str(e)}")
        import traceback
        traceback.print_exc()
        shutdown_event.set()
    except Exception as e:
        # Suppress Windows socket errors during shutdown
        if os.name == 'nt' and '10038' in str(e):
            # This is a harmless shutdown error on Windows, ignore it
            shutdown_event.set()
            return
        print(f"[ERROR] Flask server failed to start: {str(e)}")
        import traceback
        traceback.print_exc()
        shutdown_event.set()
    finally:
        shutdown_event.set()

def run_frontend():
    """Run Next.js development server"""
    global frontend_process
    
    # Get the frontend directory path (one level up from backend)
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(backend_dir)
    frontend_dir = os.path.join(project_root, 'frontend')
    
    # Check if frontend directory exists
    if not os.path.exists(frontend_dir):
        print(f"Error: Frontend directory not found at {frontend_dir}")
        return
    
    # Check if node_modules exists, if not, install dependencies
    node_modules_path = os.path.join(frontend_dir, 'node_modules')
    if not os.path.exists(node_modules_path):
        print("Installing frontend dependencies...")
        subprocess.run(['npm', 'install'], cwd=frontend_dir, shell=os.name == 'nt')
    
    # Run Next.js dev server
    print("Starting Next.js frontend server...")
    try:
        if os.name == 'nt':  # Windows
            # Use CREATE_NEW_PROCESS_GROUP to avoid batch job prompt
            frontend_process = subprocess.Popen(
                ['npm', 'run', 'dev'],
                cwd=frontend_dir,
                shell=True,
                creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if hasattr(subprocess, 'CREATE_NEW_PROCESS_GROUP') else 0
            )
        else:  # Unix/Linux/Mac
            frontend_process = subprocess.Popen(
                ['npm', 'run', 'dev'],
                cwd=frontend_dir,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE
            )
        
        # Wait for the process to complete, but check for shutdown periodically
        while frontend_process.poll() is None and not shutdown_event.is_set():
            try:
                frontend_process.wait(timeout=1)
                break
            except subprocess.TimeoutExpired:
                continue
    except KeyboardInterrupt:
        # This will be handled by signal_handler
        shutdown_event.set()
        pass
    except Exception as e:
        print(f"[ERROR] Frontend process error: {e}")

def terminate_process_tree(pid):
    """Terminate a process and all its children"""
    if os.name == 'nt':  # Windows
        try:
            # Use taskkill to terminate process tree (avoids batch job prompt)
            subprocess.run(
                ['taskkill', '/F', '/T', '/PID', str(pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=3,
                check=False
            )
        except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
            # taskkill might not be available or process already dead
            pass
    else:  # Unix/Linux/Mac
        try:
            # Send SIGTERM to process group
            os.killpg(os.getpgid(pid), signal.SIGTERM)
            time.sleep(1)
            # Force kill if still running
            try:
                os.killpg(os.getpgid(pid), signal.SIGKILL)
            except (ProcessLookupError, OSError):
                # Process already terminated
                pass
        except (ProcessLookupError, OSError):
            # Process doesn't exist or no permission
            pass

def cleanup_processes():
    """Clean up all processes and threads"""
    global frontend_process, _is_shutting_down
    
    # Mark that we're shutting down (for exception handler)
    _is_shutting_down = True
    
    print("\n" + "=" * 50)
    print("Shutting down servers...")
    print("=" * 50)
    
    # Signal shutdown first to allow threads to prepare
    shutdown_event.set()
    
    # Stop frontend process
    if frontend_process:
        try:
            print("[INFO] Stopping Next.js frontend server...")
            # Check if process is still running
            if frontend_process.poll() is None:
                if os.name == 'nt':  # Windows
                    # On Windows, terminate the process tree to avoid batch job prompt
                    try:
                        terminate_process_tree(frontend_process.pid)
                        # Wait a bit for process to terminate
                        time.sleep(0.5)
                        if frontend_process.poll() is None:
                            frontend_process.wait(timeout=2)
                    except (subprocess.TimeoutExpired, ProcessLookupError, OSError):
                        # Process already terminated or doesn't exist
                        pass
                else:  # Unix/Linux/Mac
                    frontend_process.terminate()
                    try:
                        frontend_process.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        frontend_process.kill()
                        frontend_process.wait(timeout=2)
            print("[OK] Frontend server stopped")
        except Exception as e:
            print(f"[WARNING] Error stopping frontend: {e}")
            try:
                if frontend_process.poll() is None:
                    frontend_process.kill()
                    frontend_process.wait(timeout=1)
            except Exception:
                pass
    
    # Flask is running in main thread with reloader
    # On Windows, give Flask's server thread a moment to shut down gracefully
    # This helps avoid the "WinError 10038" socket error during shutdown
    print("[INFO] Stopping Flask backend server...")
    if os.name == 'nt':  # Windows
        # Give Flask's server thread time to finish its current select operation
        # This reduces the chance of the socket error during shutdown
        time.sleep(0.3)
    
    print("[OK] All servers stopped successfully")
    print("=" * 50)

def signal_handler(sig, frame):
    """Handle Ctrl+C gracefully"""
    print("\n[INFO] Received shutdown signal (Ctrl+C)...")
    cleanup_processes()
    # On Windows, give a small delay before force exit to allow server threads
    # to finish gracefully and avoid socket errors
    if os.name == 'nt':
        time.sleep(0.2)
    # Force exit after cleanup
    os._exit(0)

def run_frontend_thread():
    """Run frontend in a separate thread"""
    global frontend_process
    try:
        run_frontend()
    except Exception as e:
        print(f"[ERROR] Frontend thread error: {e}")

if __name__ == '__main__':
    # Register signal handler for graceful shutdown
    # Note: Signal handlers MUST be set in the main thread
    signal.signal(signal.SIGINT, signal_handler)
    if hasattr(signal, 'SIGTERM'):
        signal.signal(signal.SIGTERM, signal_handler)
    
    # Register cleanup function to run on exit
    atexit.register(cleanup_processes)
    
    print("=" * 50)
    print("Starting Meru Logistics Development Servers")
    print("=" * 50)
    print("Backend (Flask): http://localhost:5000")
    print("Frontend (Next.js): http://localhost:3000")
    print("=" * 50)
    print("Press Ctrl+C to stop both servers")
    print("=" * 50)
    
    # IMPORTANT: Flask with reloader MUST run in the main thread because
    # the reloader needs to set signal handlers, which only work in the main thread.
    # So we run the frontend in a background thread instead.
    
    # Start frontend in a background thread
    print("[INFO] Starting Next.js frontend server in background thread...")
    frontend_thread = threading.Thread(target=run_frontend_thread, daemon=True, name="FrontendServer")
    frontend_thread.start()
    
    # Give frontend a moment to start
    time.sleep(2)
    
    # Now run Flask in the main thread (this is required for reloader to work)
    # Flask will block here, and the reloader will handle file watching
    print("[INFO] Starting Flask backend server in main thread...")
    print("[INFO] Flask reloader is enabled - server will auto-restart on file changes")
    try:
        run_flask()
    except KeyboardInterrupt:
        signal_handler(None, None)
    except Exception as e:
        print(f"[ERROR] Unexpected error: {e}")
        cleanup_processes()
        sys.exit(1)
