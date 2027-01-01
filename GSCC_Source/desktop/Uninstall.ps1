$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$root=Split-Path -Parent $PSScriptRoot
$pkg=Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw|ConvertFrom-Json
if($pkg.name -ne 'gameserver-control-center'){throw 'Unbekannter Installationspfad.'}
if(@(Get-Process -Name GSCC -ErrorAction SilentlyContinue|Where-Object {$_.Path -eq (Join-Path $root 'GSCC.exe')}).Count -gt 0){
 [Windows.Forms.MessageBox]::Show('Bitte GSCC-Desktop-Fenster zuerst schließen.','GSCC deinstallieren')|Out-Null;exit 2
}
$cfg=Get-Content -LiteralPath (Join-Path $root 'data\config.json') -Raw|ConvertFrom-Json
$task=Get-ScheduledTask -TaskName 'GSCC-Manager' -ErrorAction SilentlyContinue
if((Get-NetTCPConnection -LocalPort $cfg.port -State Listen -ErrorAction SilentlyContinue) -or ($task -and $task.State -eq 'Running')){
 [Windows.Forms.MessageBox]::Show('Zuerst Gameserver sicher stoppen und GSCC-Manager beenden. Spielstaende werden nicht geloescht.','GSCC deinstallieren')|Out-Null;exit 2
}
if([Windows.Forms.MessageBox]::Show('Programm entfernen? Konfiguration, Spielstaende, Backups, SteamCMD und Gameserver bleiben erhalten.','GSCC deinstallieren','YesNo','Question') -ne 'Yes'){exit 2}
if($task){
 $valid=@($task.Actions|Where-Object {$_.WorkingDirectory -and $_.WorkingDirectory.TrimEnd('\') -eq $root.TrimEnd('\') -and $_.Arguments -like ('*'+(Join-Path $root 'scripts\run.ps1')+'*')}).Count -eq 1
 if($valid){Unregister-ScheduledTask -TaskName 'GSCC-Manager' -Confirm:$false}
}
foreach($short in @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'GameServer Control Center.lnk'),(Join-Path ([Environment]::GetFolderPath('CommonPrograms')) 'GameServer Control Center.lnk'))){if(Test-Path -LiteralPath $short){Remove-Item -LiteralPath $short -Force}}
$reg='HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\GSCC'
if(Test-Path $reg){Remove-Item -LiteralPath $reg -Force}
foreach($item in @('GSCC.exe','GSCC_Stop.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','src','public','scripts','desktop\sdk','third-party')){
 $target=Join-Path $root $item
 if(Test-Path -LiteralPath $target){Remove-Item -LiteralPath $target -Recurse -Force -ErrorAction Stop}
}
[Windows.Forms.MessageBox]::Show("GSCC-Programm entfernt. Daten bleiben in $root\data.",'GSCC')|Out-Null

exit 0
