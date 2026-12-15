@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "DORA_PORT=43117"
where.exe node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 or 22 and reopen this launcher.
  pause
  popd
  exit /b 1
)
node local\dora.mjs chat
if errorlevel 1 (
  pause
  popd
  exit /b 1
)
popd
endlocal
