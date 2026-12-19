@echo off
setlocal EnableExtensions DisableDelayedExpansion
title APEX Fleet - Convergence
echo APEX Fleet - Convergence
echo.
pushd "%~dp0" || goto folderError
if not exist "scripts\launcher.mjs" goto wrongFolder
where.exe node.exe >nul 2>&1 || goto nodeError
node.exe -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>20 || (major===20 && minor>=19) ? 0 : 1)"
if errorlevel 1 goto nodeError
node.exe scripts\launcher.mjs %*
if errorlevel 1 goto failed
popd
exit /b 0

:nodeError
echo Use Node.js 24 LTS from https://nodejs.org/ then open this launcher again.
goto failed
:wrongFolder
echo Use Extract All on the full convergence-live ZIP. Keep the scripts folder beside the launcher.
:failed
popd
pause
exit /b 1
:folderError
echo Windows could not open the game folder. Extract the ZIP to a local folder.
pause
exit /b 1
