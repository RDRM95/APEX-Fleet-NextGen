@echo off
setlocal EnableExtensions DisableDelayedExpansion
title APEX Fleet - Remastered
echo APEX Fleet - Remastered
echo.

rem Always run in the extracted game folder, even when started from a shortcut.
pushd "%~dp0" || goto folderError
if not exist "package.json" goto wrongFolder
if not exist "package-lock.json" goto wrongFolder
if not exist "src\main.ts" goto wrongFolder
if not exist "index.html" goto wrongFolder

where.exe node.exe >nul 2>&1 || goto nodeError
where.exe npm.cmd >nul 2>&1 || goto nodeError
node.exe -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit((major===20 && minor>=19) || (major===22 && minor>=12) || major>=23 ? 0 : 1)"
if errorlevel 1 goto nodeError
node.exe -e "if (require('./package.json').name !== 'apex-fleet-remaster') process.exit(1)"
if errorlevel 1 goto wrongFolder

rem Reuse a matching npm installation, including one made before this launcher.
if not exist "node_modules\.bin\vite.cmd" goto install
node.exe -e "const lock=require('./package-lock.json').packages; const root=lock['']; for(const name of Object.keys({...root.dependencies,...root.devDependencies})){const dir='node_modules/'+name; if(require('./'+dir+'/package.json').version !== lock[dir].version) process.exit(1)}" 2>nul
if not errorlevel 1 goto play

:install
echo Installing the game dependencies with npm. The first launch needs internet access.
call npm.cmd ci --include=dev --include=optional --no-audit --no-fund
if errorlevel 1 goto installError

:play
echo Starting the Local GPU edition in your default browser.
echo If no tab opens once Vite is ready, visit http://127.0.0.1:5186/?profile=local-gpu
echo Keep this window open while playing. Close it to stop the game server.
echo.
call npm.cmd run play
if errorlevel 1 goto playError
popd
exit /b 0

:nodeError
echo Node.js with npm is required. Use Node.js 24 LTS from https://nodejs.org/
echo Supported versions are 20.19 or later in Node 20, or Node 22.12 and newer.
goto failed

:installError
echo npm could not install the game. Check your connection and the error above.
echo Use an extracted folder where you can write files, then try again.
goto failed

:playError
echo The game server could not start. See the error above.
echo If port 5186 is in use, close the other APEX launcher window and try again.
goto failed

:wrongFolder
echo Extract the entire remaster ZIP first. Keep this launcher beside package.json.
:failed
popd
pause
exit /b 1

:folderError
echo Windows could not open the game folder. Extract the ZIP to a local folder.
pause
exit /b 1
