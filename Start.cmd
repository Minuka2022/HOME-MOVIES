@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 24 or newer from nodejs.org first. & pause & exit /b 1)
node server.mjs
pause
