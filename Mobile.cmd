@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies, this only happens the first time...
  call npm install
)
echo.
echo Open the Network address below on your phone, on the same Wi-Fi.
echo.
call npm run mobile
