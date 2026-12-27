# Project Alpha — GitHub Collaboration Guide (Two Developers)

## Branch Structure

```text
main            ← Stable, reviewed releases only. Never push directly.
 └── develop    ← Daily shared integration branch.
      ├── feature/frontend-...   (Member 1)
      ├── feature/backend-...    (Member 2)
      └── bugfix/...             (Targeted fixes)
```

## Safe Setup on Windows 11

```powershell
# Verify tools
node -v
npm -v
git --version

# Configure your identity (once per PC)
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

# Initialize local repo ONLY when you're ready to push to a new GitHub repo
git init
git checkout -b main
git add .
git commit -m "chore: initial Project Alpha baseline"
git checkout -b develop
```

## Daily Pull Request Workflow

1. Pull latest `develop`: `git checkout develop && git pull origin develop`
2. Create a task branch: `git checkout -b feature/frontend-search-polish`
3. Edit only your assigned files and test locally (`npm run lint && npm run build`).
4. Commit small, clear snapshots: `git commit -m "feat: improve shop search empty state"`
5. Push your branch: `git push -u origin feature/frontend-search-polish`
6. Open a **Pull Request** into `develop` on GitHub so your teammate can review.
7. Never commit `.env` files, `node_modules/`, or `dist/` (already ignored in `.gitignore`).
