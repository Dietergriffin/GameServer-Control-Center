@echo off
cd /d "%~dp0"
if exist "GSCC.exe" (
  start "" "%~dp0GSCC.exe"
  exit /b 0
)
powershell.exe -NoProfile -File "%~dp0scripts\start.ps1"
pause
