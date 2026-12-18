@echo off
setlocal
if not exist "%~dp0APEX Fleet.html" (
  echo Extract all the files from the ZIP before launching.
  pause
  exit /b 1
)
start "" "%~dp0APEX Fleet.html"
