; Standard NSIS installer. Build at project root with makensis -NOCD installer/nsis/GSCC.nsi.
; All files are conventional installer resources. No custom PE launcher.
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"
Name "GameServer Control Center 0.3.2"
!ifndef OUTPUT
!define OUTPUT "GSCC_Setup_V0.3.2_x64.exe"
!endif
OutFile "${OUTPUT}"
InstallDir "$PROGRAMFILES64\GSCC Installer\0.3.2"
RequestExecutionLevel admin
SetCompressor zlib
SetOverwrite on
ShowInstDetails show
ShowUninstDetails show
Icon "desktop\gscc.ico"
UninstallIcon "desktop\gscc.ico"
VIProductVersion "0.3.2.0"
VIAddVersionKey /LANG=1031 "ProductName" "GameServer Control Center"
VIAddVersionKey /LANG=1031 "CompanyName" "GSCC Project"
VIAddVersionKey /LANG=1031 "LegalCopyright" "GSCC Project – MIT"
VIAddVersionKey /LANG=1031 "FileDescription" "GSCC Standard Windows Installer"
VIAddVersionKey /LANG=1031 "FileVersion" "0.3.2.0"
VIAddVersionKey /LANG=1031 "ProductVersion" "0.3.2"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "GameServer Control Center 0.3.2"
!define MUI_WELCOMEPAGE_TEXT "Dieses Setup installiert die GSCC-Desktop-Anwendung und öffnet anschließend den Einrichtungsassistenten. Vorhandene GSCC-Daten und Spielstände bleiben erhalten.$\r$\n$\r$\nWindows Server 2022 (Desktop Experience) oder kompatibles 64-Bit-Windows wird benötigt. Beenden Sie vor einem Upgrade Gameserver kontrolliert und anschließend den GSCC-Manager."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "LICENSE"
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "GSCC Installation abgeschlossen"
!define MUI_FINISHPAGE_TEXT "Öffnen Sie GameServer Control Center über die Desktop-Verknüpfung oder das Startmenü. Die Spiele und Einstellungen verbleiben an ihrem bisherigen Speicherort."
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

Function .onInit
 ${IfNot} ${RunningX64}
  MessageBox MB_ICONSTOP|MB_OK "GSCC benötigt ein 64-Bit-Windows."
  Abort
 ${EndIf}
 SetRegView 64
 SetShellVarContext all
 StrCpy $INSTDIR "$PROGRAMFILES64\GSCC Installer\0.3.2"
FunctionEnd

Section "GSCC Installation" SEC01
 DetailPrint "Installationsdateien im geschützten Programmordner vorbereiten ..."
 SetOutPath "$INSTDIR"
 File "package.json"
 File "LICENSE"
 File "README.md"
 File "README_DE.md"
 File "SECURITY.md"
 File "CONTRIBUTING.md"
 File "Start_GSCC.bat"
 File "Stop_GSCC.bat"
 SetOutPath "$INSTDIR\dist"
 File /r "dist\*.*"
 SetOutPath "$INSTDIR\src"
 File /r "src\*.*"
 SetOutPath "$INSTDIR\public"
 File /r "public\*.*"
 SetOutPath "$INSTDIR\scripts"
 File /r "scripts\*.*"
 SetOutPath "$INSTDIR\desktop"
 File /r "desktop\*.*"
 SetOutPath "$INSTDIR\docs"
 File /r "docs\*.*"
 SetOutPath "$INSTDIR\third-party"
 File /r "third-party\*.*"
 SetOutPath "$INSTDIR\installer"
 File "installer\SetupWizard.ps1"
 File "installer\CredentialsDialog.ps1"
 SetOutPath "$INSTDIR"
 WriteUninstaller "$INSTDIR\GSCC_Uninstall.exe"
 ; Launch the installed, readable settings wizard, respecting Windows PowerShell policy.
 ; No security settings are changed. Exit code 0 is required before reporting success.
 DetailPrint "GSCC-Einrichtungsassistent öffnen ..."
 SetDetailsPrint both
 ; Show only the graphical settings assistant while it is active.
 HideWindow
 ClearErrors
 ${DisableX64FSRedirection}
 ExecWait '"$WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -WindowStyle Hidden -File "$INSTDIR\installer\SetupWizard.ps1"' $0
 ${If} ${Errors}
  StrCpy $1 1
 ${Else}
  StrCpy $1 0
 ${EndIf}
 ${EnableX64FSRedirection}
 ShowWindow $HWNDPARENT 5
 BringToFront
 ${If} $1 == 1
  MessageBox MB_ICONSTOP|MB_OK "Der Einrichtungsassistent konnte nicht gestartet werden. Windows-Richtlinien und Sicherheitsmeldungen prüfen; Schutzfunktionen nicht deaktivieren."
  SetErrorLevel 1
  Quit
 ${EndIf}
 ${If} $0 != 0
  MessageBox MB_ICONEXCLAMATION|MB_OK "Einrichtung nicht abgeschlossen (Code $0). Sie können das Setup erneut öffnen. Keine Schutzrichtlinien ändern."
  SetErrorLevel $0
  Quit
 ${EndIf}
 DetailPrint "Einrichtungsassistent erfolgreich beendet."
SectionEnd

Function un.onInit
 ${IfNot} ${RunningX64}
  Abort
 ${EndIf}
 SetRegView 64
 SetShellVarContext all
 ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\GSCC" "InstallLocation"
 ${If} $0 == ""
  MessageBox MB_ICONSTOP|MB_OK "Keine registrierte GSCC-Installation gefunden."
  Abort
 ${EndIf}
 ${If} $0 != $INSTDIR
  MessageBox MB_ICONSTOP|MB_OK "Der Installationspfad stimmt nicht mit der registrierten GSCC-Installation überein."
  Abort
 ${EndIf}
FunctionEnd

Section "Uninstall"
 ClearErrors
 ${DisableX64FSRedirection}
 ExecWait '"$WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -File "$INSTDIR\desktop\Uninstall.ps1"' $0
 ${EnableX64FSRedirection}
 ${If} ${Errors}
  MessageBox MB_ICONSTOP|MB_OK "Deinstallation konnte nicht gestartet werden. Keine Schutzrichtlinien ändern."
  SetErrorLevel 1
  Abort
 ${EndIf}
 ${If} $0 != 0
  MessageBox MB_ICONEXCLAMATION|MB_OK "Deinstallation nicht abgeschlossen (Code $0)."
  SetErrorLevel $0
  Abort
 ${EndIf}
 Delete "$INSTDIR\GSCC_Uninstall.exe"
 DetailPrint "GSCC-Programm entfernt. Daten, Spiele, SteamCMD und Sicherungen bleiben erhalten."
SectionEnd
