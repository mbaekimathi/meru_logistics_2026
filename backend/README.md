# Meru Logistics Backend

Flask backend API for the Meru Logistics management system.

## Getting Started

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Configure environment:
   - For **local development**: Create a `.env` file with your local database settings
   - For **cPanel hosting**: Set `ENVIRONMENT=hosted` in your environment variables (or set `DEPLOYMENT_ENV=hosted`)
   
   The system will automatically use the correct credentials:
   - **Local**: Uses credentials from `.env` file (defaults: localhost, root, empty password)
   - **Hosted**: Uses cPanel credentials (localhost, kwetude1_meru_logistics, Itskimathi007)

4. Run the application:
```bash
python app.py
```

This will start both servers simultaneously:
- **Backend (Flask)**: `http://localhost:5000`
- **Frontend (Next.js)**: `http://localhost:3000`

The script will automatically:
- Install frontend dependencies if `node_modules` doesn't exist
- Start Flask backend in a separate thread
- Start Next.js frontend in the main process
- Handle graceful shutdown with Ctrl+C

**Note**: Make sure you have Node.js and npm installed for the frontend to run.

## Project Structure

- `app/` - Main application package
  - `auth/` - Authentication module
  - `orders/` - Orders management
  - `riders/` - Riders management
  - `fleet/` - Fleet management
  - `payments/` - Payments processing
  - `dashboard/` - Dashboard data
  - `admin/` - Admin-only features
  - `models/` - Database models
  - `services/` - Business logic services
  - `utils/` - Utility functions

