@echo off
setlocal
title TaskFollowUp Offline Server
cd /d "%~dp0"

echo ==================================================
echo   TaskFollowUp - Offline Local Git Launcher
echo ==================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is NOT installed or not in PATH.
  echo Please install Node.js LTS (v20 or v22) from the offline installer first.
  pause
  exit /b 1
)

where git >nul 2>nul
if errorlevel 1 (
  echo [WARNING] Git is NOT installed or not in PATH.
  echo The app will open, but local Git version control requires Git for Windows.
)

if not exist "dist\index.html" (
  echo [INFO] Built app not found in dist\. Building now...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build failed. Make sure dist\ was pre-built before copying to an offline PC.
    pause
    exit /b 1
  )
)

set PORT=4173
echo [INFO] Starting local server on http://127.0.0.1:%PORT%
start "" "http://127.0.0.1:%PORT%"
node server\localBridge.mjs

pause
