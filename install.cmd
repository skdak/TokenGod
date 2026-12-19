@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows.ps1" -Install
if errorlevel 1 (
 echo Installation failed. Check Node.js 22+, winget and the errors above.
 if not defined TG_TEST pause
 exit /b 1
)
echo Ready. Double-click start.cmd
