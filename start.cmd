@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows.ps1" -Project "%~1"
if errorlevel 1 (
 echo Startup failed. Run install.cmd and check port 48317.
 if not defined TG_TEST pause
 exit /b 1
)
