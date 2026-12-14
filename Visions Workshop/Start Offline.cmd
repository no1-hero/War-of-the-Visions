@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 20 or newer first. & pause & exit /b 1)
start "" "Offline.html"
node scripts/offline.mjs --host 127.0.0.1 --port 4173
if errorlevel 1 pause
