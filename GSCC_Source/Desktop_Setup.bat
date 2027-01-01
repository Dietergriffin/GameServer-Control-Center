@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -STA -File "%~dp0installer\SetupWizard.ps1"
pause
