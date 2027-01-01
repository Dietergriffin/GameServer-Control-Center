$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$cfg=Get-Content -LiteralPath (Join-Path $root 'data\config.json') -Raw | ConvertFrom-Json
$listener=Get-NetTCPConnection -LocalPort $cfg.port -State Listen -ErrorAction SilentlyContinue
if($listener){return}
$task=Get-ScheduledTask -TaskName 'GSCC-Manager' -ErrorAction SilentlyContinue
if($task){
 $valid=@($task.Actions|Where-Object {$_.WorkingDirectory -and $_.WorkingDirectory.TrimEnd('\') -eq $root.TrimEnd('\') -and $_.Arguments -like ('*'+(Join-Path $root 'scripts\run.ps1')+'*')}).Count -eq 1
 if(-not $valid){throw 'Fremde Aufgabe namens GSCC-Manager.'}
 if(@($task.Actions|Where-Object {$_.Arguments -match '(?i)-ExecutionPolicy\s+Bypass'}).Count -gt 0){throw 'Alte GSCC-Startaufgabe: bitte über Setup erneuern, ohne Änderung der PowerShell-Sicherheitsrichtlinie.'}
 if($task.State -ne 'Running'){Start-ScheduledTask -TaskName 'GSCC-Manager'}
 return
}
$n=Get-Command node.exe -ErrorAction SilentlyContinue
$node=if($n){$n.Source}else{Join-Path $env:ProgramFiles 'nodejs\node.exe'}
if(-not(Test-Path -LiteralPath $node)){throw 'Node.js wurde nicht gefunden.'}
$launcher=Join-Path $root 'scripts\run.ps1'
Start-Process -FilePath 'powershell.exe' -WorkingDirectory $root -ArgumentList ('-NoProfile -File "'+$launcher+'" -Node "'+$node+'"') -WindowStyle Hidden
