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

## Login page (Firebase)
1. Create a Firebase project and add a Web app.
2. Paste the settings into `firebase-config.js`.
3. Authentication > Sign-in method: turn on Google and Email/Password.
4. Authentication > Settings > Authorized domains: add your Vercel domain.
5. After login you land on `app.html` (blank page with "test" and a Log out button). Login stays after closing the browser.
6. Test with a local server (for example VS Code Live Server), not by double-clicking the file.
