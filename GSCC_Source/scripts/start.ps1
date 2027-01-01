$ErrorActionPreference='Stop'
$root=(Split-Path -Parent $PSScriptRoot).TrimEnd('\')
Set-Location -LiteralPath $root
$config=Join-Path $root 'data\config.json'
if(-not(Test-Path -LiteralPath $config)){throw 'Konfiguration fehlt. Bitte zuerst Install_GSCC.bat ausfuehren.'}
$cfg=Get-Content -LiteralPath $config -Raw | ConvertFrom-Json
$url="http://127.0.0.1:$($cfg.port)"
$task=Get-ScheduledTask -TaskName 'GSCC-Manager' -ErrorAction SilentlyContinue
if($task){
 $valid=@($task.Actions | Where-Object { $_.WorkingDirectory -and $_.WorkingDirectory.TrimEnd('\') -eq $root -and $_.Arguments -like ('*'+(Join-Path $root 'scripts\run.ps1')+'*') }).Count -eq 1
 if(-not $valid){throw 'Fremde Aufgabe namens GSCC-Manager erkannt. Abbruch.'}
 if(@($task.Actions|Where-Object {$_.Arguments -match '(?i)-ExecutionPolicy\s+Bypass'}).Count -gt 0){throw 'Alte GSCC-Startaufgabe: Setup öffnen und Startaufgabe erneuern.'}
 if($task.State -ne 'Running'){Start-ScheduledTask -TaskName 'GSCC-Manager' -ErrorAction Stop}
 Start-Process $url
 Write-Host "Dashboard: $url"
 return
}
$listener=Get-NetTCPConnection -LocalPort $cfg.port -State Listen -ErrorAction SilentlyContinue
if($listener){Write-Host "Port ist bereits belegt. Falls der GSCC-Manager laeuft, oeffne $url im Browser.";return}
$node=(Get-Command node.exe -ErrorAction Stop).Source
Write-Host "Dashboard: $url"
Write-Host 'Dieses Fenster fuer den manuellen Betrieb geoeffnet lassen.'
# Open browser after a brief delay without closing or detaching the manager.
Start-Process -FilePath 'powershell.exe' -ArgumentList "-NoProfile -Command `"Start-Sleep -Seconds 2; Start-Process '$url'`"" -WindowStyle Hidden
& $node (Join-Path $root 'src\server.mjs')
exit $LASTEXITCODE
