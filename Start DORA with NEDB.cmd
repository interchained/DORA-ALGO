@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "DORA_PORT=43117"
set "DORA_STORAGE=nedb"
where.exe node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 or 22 with npm and reopen this launcher.
  goto :fail
)
if not exist "local\embedded\node_modules\nedb-engine\index.js" (
  echo Installing the pinned embedded NEDB package for DORA Talk...
  call npm.cmd ci --prefix local\embedded --ignore-scripts --no-audit --no-fund
  if errorlevel 1 goto :fail
)
node local\dora.mjs start
if errorlevel 1 (
  echo If a previous version is running, use Stop DORA.cmd first.
  goto :fail
)
start "" "http://127.0.0.1:43117/"
popd
exit /b 0
:fail
pause
popd
exit /b 1
