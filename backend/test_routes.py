"""Quick test script to verify routes are registered"""
import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from app import create_app
    from app.config import Config
    
    app = create_app(Config)
    
    print("\n" + "="*60)
    print("REGISTERED ROUTES")
    print("="*60)
    
    employee_routes = [rule for rule in app.url_map.iter_rules() if 'employee' in rule.rule]
    if employee_routes:
        print("\nEmployee Auth Routes:")
        for rule in employee_routes:
            methods = ', '.join([m for m in rule.methods if m not in ['HEAD', 'OPTIONS']])
            print(f"  {rule.rule:50} [{methods}]")
    else:
        print("\n[WARNING] No employee routes found!")
    
    print("\nAll API Routes:")
    api_routes = [rule for rule in app.url_map.iter_rules() if '/api/' in rule.rule]
    for rule in sorted(api_routes, key=lambda x: x.rule):
        methods = ', '.join([m for m in rule.methods if m not in ['HEAD', 'OPTIONS']])
        print(f"  {rule.rule:50} [{methods}]")
    
    print("\n" + "="*60)
    print("Route check complete!")
    print("="*60 + "\n")
    
except Exception as e:
    print(f"\n[ERROR] Failed to load app: {str(e)}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
