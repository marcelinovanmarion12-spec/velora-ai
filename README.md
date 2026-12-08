# Velora AI

Static site. Images are in `images/` (SVG). Replace them with your own artwork if you like.

## GitHub
git init
git add .
git commit -m "Velora AI home page"
git branch -M main
git remote add origin https://github.com/JOUW-NAAM/velora-ai.git
git push -u origin main

## Vercel
vercel.com → Add New → Project → import the repo → Deploy.

## Login page
`login.html` has email/password and Google buttons. For now they only show
"not released yet". To make them real, connect Firebase Auth or Supabase in `login.js`
(see the TODO comments). Google sign-in needs a Google Cloud / Firebase project.
