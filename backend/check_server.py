"""Quick script to check if Flask server is running"""
import requests
import sys

def check_server():
    base_url = "http://localhost:5000"
    
    print("\n" + "="*60)
    print("CHECKING FLASK SERVER STATUS")
    print("="*60)
    
    # Test health endpoint
    try:
        response = requests.get(f"{base_url}/api/v1/health", timeout=2)
        if response.status_code == 200:
            print(f"[OK] Health endpoint: {response.json()}")
        else:
            print(f"[WARNING] Health endpoint returned: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print(f"[ERROR] Cannot connect to {base_url}")
        print("         Flask server is NOT running!")
        print("\nTo start the server, run: python app.py")
        return False
    except Exception as e:
        print(f"[ERROR] {str(e)}")
        return False
    
    # Test employee test endpoint
    try:
        response = requests.get(f"{base_url}/api/v1/auth/employee/test", timeout=2)
        if response.status_code == 200:
            print(f"[OK] Employee test endpoint: {response.json()}")
        else:
            print(f"[WARNING] Employee test endpoint returned: {response.status_code}")
            print(f"         Response: {response.text[:200]}")
    except Exception as e:
        print(f"[ERROR] Employee test endpoint: {str(e)}")
    
    print("\n" + "="*60)
    print("Server check complete!")
    print("="*60 + "\n")
    return True

if __name__ == "__main__":
    check_server()

