@echo off
title Breath Buddy
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js is not installed yet.
  echo Go to https://nodejs.org, install the LTS version, then run this file again.
  echo.
  pause
  exit /b 1
)

echo Installing Breath Buddy. First time only, this can take a few minutes...
echo.
call npm install
if errorlevel 1 (
  echo.
  echo The install failed. Copy the error text above and send it to Claude.
  echo.
  pause
  exit /b 1
)

echo.
echo Finishing Electron setup (downloads the app engine, can take a minute)...
call node node_modules\electron\install.js
if errorlevel 1 (
  echo.
  echo Electron setup failed. Copy the error text above and send it to Claude.
  echo.
  pause
  exit /b 1
)

echo.
echo Starting Breath Buddy...
call npm start
echo.
echo Breath Buddy has closed.
pause
