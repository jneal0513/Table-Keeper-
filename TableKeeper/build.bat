@echo off
cd /d "%~dp0"
call npm install
if errorlevel 1 goto fail
call npm run build
if errorlevel 1 goto fail
echo.
echo Done. Your EXE is in the "dist" folder: TableKeeper-portable.exe
pause
exit /b 0
:fail
echo.
echo Build failed. See README.txt for fixes.
pause
