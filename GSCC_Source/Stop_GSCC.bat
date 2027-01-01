@echo off
cd /d "%~dp0"
echo GSCC-Manager wird kontrolliert beendet.
if exist "%~dp0GSCC_Stop.exe" (
  start "" /wait "%~dp0GSCC_Stop.exe"
  exit /b %errorlevel%
)
echo GSCC_Stop.exe fehlt. Bitte die installierte Version verwenden.
pause
exit /b 1
