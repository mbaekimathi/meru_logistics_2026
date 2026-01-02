"""Simple script to start just the Flask server for testing"""
from app import create_app
from app.config import Config
import sys
import signal
import os

def signal_handler(sig, frame):
    """Handle Ctrl+C gracefully"""
    print("\n\n[INFO] Shutting down Flask server...")
    # Force exit to ensure cleanup
    os._exit(0)

if __name__ == '__main__':
    # Register signal handler
    signal.signal(signal.SIGINT, signal_handler)
    if hasattr(signal, 'SIGTERM'):
        signal.signal(signal.SIGTERM, signal_handler)
    
    print("\n" + "="*60)
    print("STARTING FLASK BACKEND SERVER")
    print("="*60)
    print("Server will run on: http://localhost:5000")
    print("Press Ctrl+C to stop")
    print("="*60 + "\n")
    
    app = create_app(Config)
    
    try:
        app.run(debug=True, host='0.0.0.0', port=5000, use_reloader=True)
    except KeyboardInterrupt:
        print("\n\n[INFO] Server stopped by user")
        os._exit(0)
    except Exception as e:
        print(f"\n[ERROR] Failed to start server: {str(e)}")
        import traceback
        traceback.print_exc()
        os._exit(1)

