# Stop only the GSCC dashboard. Refuse when managed game processes may still run.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$cfg=Get-Content -LiteralPath (Join-Path $root 'data\config.json') -Raw|ConvertFrom-Json
$listPath=Join-Path $root 'data\instances.json'
$instances=@()
if(Test-Path -LiteralPath $listPath){$instances=@(Get-Content -LiteralPath $listPath -Raw|ConvertFrom-Json)}
$processes=@(Get-CimInstance Win32_Process|Where-Object ExecutablePath)
foreach($s in $instances){
 if($s.dir){
  $prefix=$s.dir.TrimEnd('\')+'\'
  if(@($processes|Where-Object {$_.ExecutablePath.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)}).Count -gt 0){throw "Gameserver noch aktiv: $($s.name). Zuerst sauber stoppen."}
 }
}
$steam=Get-CimInstance Win32_Process|Where-Object {$_.ExecutablePath -and $_.ExecutablePath -eq $cfg.steam}
if($steam){throw 'SteamCMD läuft noch. Bitte auf Abschluss warten.'}
if((Test-Path -LiteralPath (Join-Path $root 'data\pack-download.active')) -and @($processes|Where-Object {$_.Name -eq 'node.exe' -and $_.CommandLine -like ('*'+(Join-Path $root 'src\server.mjs')+'*')}).Count -gt 0){throw 'Modpack-Download läuft möglicherweise noch. Bitte zuerst Abschluss abwarten.'}
$task=Get-ScheduledTask -TaskName 'GSCC-Manager' -ErrorAction SilentlyContinue
if($task){
 $valid=@($task.Actions|Where-Object {$_.WorkingDirectory -and $_.WorkingDirectory.TrimEnd('\') -eq $root.TrimEnd('\') -and $_.Arguments -like ('*'+(Join-Path $root 'scripts\run.ps1')+'*')}).Count -eq 1
 if(-not $valid){throw 'Fremde Aufgabe namens GSCC-Manager. Keine Änderung.'}
 if($task.State -eq 'Running'){Stop-ScheduledTask -TaskName 'GSCC-Manager'}
}
$processes=@(Get-CimInstance Win32_Process|Where-Object ExecutablePath)
# Only the exact elevated Node controller whose command line contains the absolute app script.
$managerScript=Join-Path $root 'src\server.mjs'
$manager=@($processes|Where-Object {$_.Name -eq 'node.exe' -and $_.CommandLine -and $_.CommandLine.IndexOf($managerScript,[StringComparison]::OrdinalIgnoreCase) -ge 0})
foreach($p in $manager){
 $live=Get-CimInstance Win32_Process -Filter ("ProcessId="+$p.ProcessId) -ErrorAction SilentlyContinue
 if($live -and $live.CreationDate -eq $p.CreationDate -and $live.CommandLine -and $live.CommandLine.IndexOf($managerScript,[StringComparison]::OrdinalIgnoreCase) -ge 0){
  try{Stop-Process -Id $p.ProcessId -ErrorAction Stop}catch{if(Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue){throw}}
 }
}
Write-Host 'GSCC-Manager beendet. Keine Gameserver wurden beendet.'
