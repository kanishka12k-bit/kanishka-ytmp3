# Free hosting steps (GitHub + Render)

1. Install Git:            winget install Git.Git   (then restart PowerShell / VS Code)
2. Git setup:             git config --global user.name "Kanishka"
                          git config --global user.email "your-email@example.com"
3. Create repo:           https://github.com/new  -> name kanishka-ytmp3 -> Public
                          (do NOT tick README / .gitignore / license) -> Create
4. Upload (in this folder's terminal; replace YOUR-USERNAME):
     git init
     git add .
     git commit -m "Initial commit"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/kanishka-ytmp3.git
     git push -u origin main
5. Deploy:               https://render.com -> Sign up with GitHub
                          https://dashboard.render.com/new/web-service
                          pick the repo -> Language: Docker -> Region: Singapore
                          Instance Type: Free -> Health Check Path: /health -> Create
6. Test:                 open  https://YOUR-SERVICE.onrender.com/health  -> {"ok":true}
                          then paste a YouTube link on the main page and press Convert.
7. If "YouTube is blocking this server":
     - make a throwaway Google account, log in to youtube.com in Chrome
     - export cookies with the "Get cookies.txt LOCALLY" extension -> cookies.txt (never commit it)
     - Render -> your service -> Environment -> Secret Files: filename cookies.txt, paste contents
     - Environment Variable: YT_COOKIES_FILE = /etc/secrets/cookies.txt
     - Save, rebuild, and deploy
8. Later changes:        git add .  /  git commit -m "change"  /  git push   (Render redeploys)
