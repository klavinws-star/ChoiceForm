@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 20+ from https://nodejs.org/
  pause
  exit /b 1
)
start "" "http://localhost:8787"
echo ChoiceForm: localhost:8787
node server.js
pause
