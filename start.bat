@echo off
title Kanishka YouTube to MP3
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is missing. Install it from https://nodejs.org & pause & exit /b)
where yt-dlp >nul 2>nul || (echo yt-dlp is missing. Run: winget install yt-dlp.yt-dlp & pause & exit /b)
where ffmpeg >nul 2>nul || (echo ffmpeg is missing. Run: winget install Gyan.FFmpeg & pause & exit /b)
where deno >nul 2>nul || (echo deno is missing. Run: winget install DenoLand.Deno & pause & exit /b)
if not exist node_modules call npm install --omit=dev
start "" http://localhost:3000
node server.js
pause
