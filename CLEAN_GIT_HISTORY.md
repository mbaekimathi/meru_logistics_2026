# Clean Git History to Remove Secrets

## Problem
GitHub is blocking the push because secrets exist in git history (old commits), even though we've removed them from current files.

## Solution: Rewrite Git History

### Option 1: Start Fresh (Easiest - Recommended)

If you haven't pushed successfully yet, start with a clean history:

```powershell
# Navigate to project
cd "C:\Users\kim\OneDrive\Documentos\TECH MTAANI\meru logistics"

# Remove the .git folder to start fresh
Remove-Item -Recurse -Force .git

# Initialize new git repo
git init

# Add all files (secrets are now removed)
git add .

# Create initial commit
git commit -m "Initial commit: Meru Logistics application"

# Add remote
git remote add origin https://github.com/mbaekimathi/meru_logistics_2026.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### Option 2: Use git filter-branch (Keep History)

If you want to keep history but remove secrets:

```powershell
# Install git-filter-repo first (if not installed)
# Or use git filter-branch

# Remove secrets from all commits
git filter-branch --force --index-filter `
  "git rm --cached --ignore-unmatch backend/app/config.py backend/check_and_fix_db.py backend/CREATE_ENV.md backend/REMOVE_MODERN_SCHOOL.md FIX_SECRETS.md" `
  --prune-empty --tag-name-filter cat -- --all

# Add the fixed files back
git add backend/app/config.py backend/check_and_fix_db.py backend/CREATE_ENV.md backend/REMOVE_MODERN_SCHOOL.md FIX_SECRETS.md
git commit -m "Remove hardcoded secrets from all files"

# Force push (WARNING: This rewrites history)
git push -f origin main
```

### Option 3: Interactive Rebase (Manual)

```powershell
# Start interactive rebase
git rebase -i --root

# In the editor, mark commits to edit, then:
# - Remove secret lines from each file
# - Continue with: git rebase --continue
```

## Recommended: Option 1 (Start Fresh)

Since you haven't successfully pushed yet, Option 1 is the cleanest approach.

