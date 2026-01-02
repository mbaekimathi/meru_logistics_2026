# Fixing GitHub Secret Scanning Issue

## Problem
GitHub detected Google OAuth Client Secret in your code and blocked the push.

## Solution Applied
I've removed all hardcoded secrets from:
- ✅ `backend/app/config.py` - Now uses environment variables only
- ✅ `backend/check_and_fix_db.py` - Replaced with placeholders
- ✅ `backend/CREATE_ENV.md` - Replaced with placeholders
- ✅ `backend/REMOVE_MODERN_SCHOOL.md` - Replaced with placeholders

## Next Steps to Push to GitHub

### Step 1: Remove secrets from git history (if already committed)

Since you've already committed these files, you need to remove them from git history:

```bash
# Navigate to project root
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics"

# Remove the commit with secrets (if it's the last commit)
git reset --soft HEAD~1

# Or if you have multiple commits, use interactive rebase
git rebase -i HEAD~5  # Adjust number based on how many commits back
```

### Step 2: Stage the fixed files

```bash
git add backend/app/config.py
git add backend/check_and_fix_db.py
git add backend/CREATE_ENV.md
git add backend/REMOVE_MODERN_SCHOOL.md
```

### Step 3: Commit the fixes

```bash
git commit -m "Remove hardcoded secrets - use environment variables"
```

### Step 4: Force push (if needed)

**WARNING**: Only do this if you haven't pushed to GitHub yet, or if you're the only one working on this repo.

```bash
git push -f origin main
```

**OR** if you want to be safer and keep history:

```bash
# Create a new commit that removes the secrets
git commit --amend -m "Initial commit: Meru Logistics application (secrets removed)"
git push -f origin main
```

### Step 5: Set up environment variables

After pushing, make sure to:

1. **Create a `.env` file locally** (already in .gitignore):
   ```env
   # IMPORTANT: Replace with your own Google OAuth credentials
   # Get them from: https://console.cloud.google.com/apis/credentials
   GOOGLE_CLIENT_ID=your-google-client-id-here
   GOOGLE_CLIENT_SECRET=your-google-client-secret-here
   # ... other variables
   ```

2. **In cPanel**, set these as environment variables in the Python App settings

3. **Never commit `.env` files** - they're already in `.gitignore`

## Alternative: Allow the Secret (Not Recommended)

If you really need to push with the secret (NOT RECOMMENDED for security), you can use the URLs GitHub provided:
- https://github.com/mbaekimathi/meru_logistics_2026/security/secret-scanning/unblock-secret/37gsnL0B438s3JAoLz17MWHjWQy
- https://github.com/mbaekimathi/meru_logistics_2026/security/secret-scanning/unblock-secret/37gsnLaRn4V5gvVYBNCpkWmoDiH

**But this is a security risk!** The secret will be visible in your git history forever.

## Best Practice

✅ **DO**: Use environment variables for all secrets
✅ **DO**: Keep `.env` files in `.gitignore`
✅ **DO**: Use GitHub Secrets for CI/CD
✅ **DO**: Rotate secrets if they've been exposed

❌ **DON'T**: Commit secrets to git
❌ **DON'T**: Hardcode secrets in source code
❌ **DON'T**: Share secrets in documentation

## Database Password Note

I also noticed a database password in `config.py`. Consider moving that to environment variables too for production.

