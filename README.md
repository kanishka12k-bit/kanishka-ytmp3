# Kanishka YouTube → MP3

Frontend: `public/index.html` (one page, same design/CSS/footer as kanishkawebstudio.pages.dev). Backend: `server.js` (Node + yt-dlp + ffmpeg).

## Why a backend is needed
Cloudflare Pages (kanishkawebstudio.pages.dev) only hosts static files. It cannot run yt-dlp/ffmpeg,
so the converter needs a small server somewhere else. The server also serves `public/`, so one
deployment is enough.

## Run locally
```
npm install
# install yt-dlp and ffmpeg first (pip install -U "yt-dlp[default]"; apt install ffmpeg; install deno)
node server.js      # http://localhost:3000
```

## Deploy (Docker: Render / Railway / Fly.io / any VPS)
1. Push this folder to a GitHub repo.
2. Create a new "Web Service" from the repo, runtime = Docker.
3. Optional env vars:
   - `ALLOWED_ORIGIN=https://your-frontend-domain` (only if the frontend is hosted elsewhere)
   - `MAX_SECONDS=3600`
   - `YT_COOKIES_FILE=/etc/secrets/cookies.txt` (see below)
4. Open the service URL. Done.

If you keep the page on Cloudflare Pages instead, add `<script>window.YT_API_BASE="https://YOUR-BACKEND-URL";</script>` before `ytmp3.js` in
`public/index.html`, and set `ALLOWED_ORIGIN` on the backend.

## Important
- YouTube often blocks cloud/datacenter IPs ("Sign in to confirm you're not a bot"). A home or
  residential-IP VPS works best; otherwise export a cookies.txt from a logged-in browser
  (use a throwaway Google account) and set `YT_COOKIES_FILE`.
- Keep yt-dlp updated (rebuild the Docker image regularly) – YouTube changes break old versions.
- Downloading YouTube content may violate YouTube's Terms of Service and copyright law.
  Use it only for content you own or have permission to download.

## Windows (run on your own PC)
1. Install once (PowerShell): `winget install OpenJS.NodeJS yt-dlp.yt-dlp Gyan.FFmpeg DenoLand.Deno`
2. Double-click `start.bat` (installs packages, starts the server, opens http://localhost:3000).
3. Do NOT open `public/index.html` by double-clicking; it must be opened through the server (http://localhost:3000).
