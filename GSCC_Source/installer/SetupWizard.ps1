# GUI installer for Windows Server 2022 Desktop Experience, PowerShell 5.1.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$src=Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'CredentialsDialog.ps1')
$script:installed=$false
$identity=[Security.Principal.WindowsIdentity]::GetCurrent()
$principal=New-Object Security.Principal.WindowsPrincipal($identity)
if(-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){[Windows.Forms.MessageBox]::Show('Bitte Setup als Administrator starten.','GSCC')|Out-Null;exit 1}
$form=New-Object Windows.Forms.Form
$form.Text='GameServer Control Center – Setup'
$form.ClientSize=New-Object Drawing.Size(760,625)
$form.StartPosition='CenterScreen';$form.FormBorderStyle='FixedDialog';$form.MaximizeBox=$false
$form.BackColor=[Drawing.Color]::FromArgb(19,25,36);$form.ForeColor=[Drawing.Color]::FromArgb(234,240,249)
$form.Font=New-Object Drawing.Font('Segoe UI',10)
function Label($txt,$x,$y,$w,$h){$l=New-Object Windows.Forms.Label;$l.Text=$txt;$l.Location=New-Object Drawing.Point($x,$y);$l.Size=New-Object Drawing.Size($w,$h);$form.Controls.Add($l);return $l}
function TextField($txt,$y){$t=New-Object Windows.Forms.TextBox;$t.Location=New-Object Drawing.Point(35,$y);$t.Size=New-Object Drawing.Size(660,25);$t.Text=$txt;$t.BackColor=[Drawing.Color]::FromArgb(38,49,66);$t.ForeColor=$form.ForeColor;$form.Controls.Add($t);return $t}
function CheckBox($txt,$y,$checked){$c=New-Object Windows.Forms.CheckBox;$c.Text=$txt;$c.Checked=$checked;$c.Location=New-Object Drawing.Point(35,$y);$c.Size=New-Object Drawing.Size(685,29);$form.Controls.Add($c);return $c}
$title=Label 'GameServer Control Center' 35 25 680 45
$title.Font=New-Object Drawing.Font('Segoe UI',23,[Drawing.FontStyle]::Bold)
$l=Label 'Desktop Edition 0.3.2 · Installation und Wiederaufnahme' 37 75 680 24;$l.ForeColor=[Drawing.Color]::LightSteelBlue
[void](Label 'Installationsordner (bestehende GSCC-Daten bleiben erhalten)' 35 116 680 24)
$dest=TextField 'C:\GameServerControl' 142
[void](Label 'SteamCMD – bestehende steamcmd.exe' 35 180 680 24)
$steam=TextField (Join-Path $env:USERPROFILE 'Documents\steamcmd\steamcmd.exe') 206
[void](Label 'Ordner für neue Gameserver' 35 244 680 24)
$games=TextField 'C:\GameServers' 270
[void](Label 'Vorhandener Satisfactory-Server (optional)' 35 308 680 24)
$import=TextField 'C:\satisfactoryserver' 334
$auto=CheckBox '24/7-Startaufgabe einrichten / erneuern (Windows-Kennwort erforderlich)' 370 $false
$deps=CheckBox 'Fehlende Voraussetzungen vom offiziellen Anbieter herunterladen' 403 $true
$reset=CheckBox 'GSCC-Dashboard-Passwort ausdrücklich neu erzeugen (optional)' 436 $false
$progress=New-Object Windows.Forms.ProgressBar;$progress.Location=New-Object Drawing.Point(35,481);$progress.Size=New-Object Drawing.Size(660,15);$progress.Minimum=0;$progress.Maximum=100;$form.Controls.Add($progress)
$status=Label 'Bereit. Bestehende GSCC-Konfiguration wird automatisch übernommen.' 35 505 680 49;$status.ForeColor=[Drawing.Color]::LightSteelBlue
$install=New-Object Windows.Forms.Button;$install.Text='Installieren / Fortsetzen';$install.Location=New-Object Drawing.Point(459,571);$install.Size=New-Object Drawing.Size(236,37);$install.BackColor=[Drawing.Color]::FromArgb(59,115,218);$install.ForeColor=[Drawing.Color]::White;$install.FlatStyle='Flat';$form.Controls.Add($install)
$cancel=New-Object Windows.Forms.Button;$cancel.Text='Abbrechen';$cancel.Location=New-Object Drawing.Point(335,571);$cancel.Size=New-Object Drawing.Size(112,37);$cancel.FlatStyle='Flat';$form.Controls.Add($cancel)
$cancel.Add_Click({$form.Close()})
function Step($percent,$message){$progress.Value=$percent;$status.Text=$message;[Windows.Forms.Application]::DoEvents()}
function ExistingTask($root){
 $task=Get-ScheduledTask -TaskName 'GSCC-Manager' -ErrorAction SilentlyContinue
 if($task){
  $valid=@($task.Actions|Where-Object {$_.WorkingDirectory -and $_.WorkingDirectory.TrimEnd('\') -eq $root.TrimEnd('\') -and $_.Arguments -like ('*'+(Join-Path $root 'scripts\run.ps1')+'*')}).Count -eq 1
  if(-not $valid){throw 'Fremde Aufgabe namens GSCC-Manager erkannt. Keine Änderung.'}
 }
 return $task
}
function FindNode{
 $n=Get-Command node.exe -ErrorAction SilentlyContinue
 if($n){$exe=$n.Source}else{$exe=Join-Path $env:ProgramFiles 'nodejs\node.exe'}
 if(Test-Path -LiteralPath $exe){$major=& $exe -p "process.versions.node.split('.')[0]";if([int]$major -ge 22){return $exe}}
 return $null
}
function GetNode($allow){
 $n=FindNode;if($n){return $n}
 if(-not $allow){throw 'Node.js 22 oder neuer installieren und Setup wiederholen.'}
 $list=Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json'
 $release=$list|Where-Object {$_.version -match '^v22\.\d+\.\d+$' -and $_.files -contains 'win-x64-msi'}|Select-Object -First 1
 if(-not $release){throw 'Kein offizielles Node.js 22 MSI gefunden.'}
 $v=$release.version;$msi=Join-Path $env:TEMP ('GSCC-node-'+[Guid]::NewGuid().ToString()+'.msi')
 try{
  Invoke-WebRequest -UseBasicParsing -Uri "https://nodejs.org/dist/$v/node-$v-x64.msi" -OutFile $msi
  $sig=Get-AuthenticodeSignature -LiteralPath $msi
  if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'OpenJS|Node\.js'){throw 'Node.js MSI: Herausgebersignatur ungültig.'}
  $proc=Start-Process msiexec.exe -ArgumentList ('/i "'+$msi+'" /passive /norestart') -PassThru -Wait
  if($proc.ExitCode -notin @(0,3010)){throw "Node.js Setup Exitcode $($proc.ExitCode)"}
 }finally{if(Test-Path $msi){Remove-Item -LiteralPath $msi -Force}}
 $n=FindNode;if(-not $n){throw 'Node.js installiert. Windows ggf. neu starten und Setup wiederholen.'}
 $env:Path=(Split-Path -Parent $n)+';'+$env:Path;return $n
}
function EnsureSteam($exe,$allow){
 if(Test-Path -LiteralPath $exe -PathType Leaf){return}
 if(-not $allow){throw 'SteamCMD fehlt. Vorhandenen Installationspfad auswählen.'}
 if([IO.Path]::GetFileName($exe) -ine 'steamcmd.exe'){throw 'SteamCMD-Dateiname muss steamcmd.exe sein.'}
 $dir=Split-Path -Parent $exe
 if((Test-Path -LiteralPath $dir) -and @(Get-ChildItem -LiteralPath $dir -Force).Count -gt 0){throw 'SteamCMD fehlt, Zielordner ist nicht leer. Bitte einen eigenen leeren Ordner wählen.'}
 New-Item -ItemType Directory -Force -Path $dir|Out-Null
 $zip=Join-Path $env:TEMP ('GSCC-steamcmd-'+[Guid]::NewGuid().ToString()+'.zip')
 try{Invoke-WebRequest -UseBasicParsing -Uri 'https://steamcdn-a.akamaihd.net/client/installer/steamcmd.zip' -OutFile $zip;Expand-Archive -LiteralPath $zip -DestinationPath $dir}
 finally{if(Test-Path $zip){Remove-Item -LiteralPath $zip -Force}}
 if(-not(Test-Path -LiteralPath $exe)){throw 'SteamCMD konnte nicht heruntergeladen werden.'}
}
$script:working=$false
$form.Add_FormClosing({if($script:working){$_.Cancel=$true}})
$install.Add_Click({
 if($script:working){return}
 $script:working=$true;$install.Enabled=$false;$cancel.Enabled=$false
 $passwordOutput=''
 try{
  $root=[IO.Path]::GetFullPath($dest.Text.Trim()).TrimEnd('\')
  if($root -eq ([IO.Path]::GetPathRoot($root)).TrimEnd('\')){throw 'Ein eigener GSCC-Unterordner ist erforderlich.'}
  $pkg=Join-Path $root 'package.json';$cfgPath=Join-Path $root 'data\config.json'
  $exists=Test-Path -LiteralPath $pkg
  if($exists){
   $old=Get-Content -LiteralPath $pkg -Raw|ConvertFrom-Json
   if($old.name -ne 'gameserver-control-center' -or $old.version -notin @('0.1.0','0.2.0','0.2.1','0.2.2','0.3.0','0.3.1','0.3.2')){throw 'Keine kompatible GSCC-Installation. Keine Dateien verändert.'}
  }elseif((Test-Path -LiteralPath $root) -and @(Get-ChildItem -LiteralPath $root -Force).Count -gt 0){throw 'Zielordner nicht leer und keine GSCC-Installation erkannt.'}
  $task=ExistingTask $root
  $cfg=$null
  if(Test-Path -LiteralPath $cfgPath){$cfg=Get-Content -LiteralPath $cfgPath -Raw|ConvertFrom-Json}
  if(($task -and $task.State -eq 'Running') -or ($cfg -and (Get-NetTCPConnection -LocalPort $cfg.port -State Listen -ErrorAction SilentlyContinue))){throw 'Der GSCC-Manager läuft noch. Bitte zuerst die Gameserver sauber stoppen, dann nur den Manager beenden und Setup erneut öffnen.'}
  if(@(Get-Process -Name GSCC -ErrorAction SilentlyContinue|Where-Object {$_.Path -eq (Join-Path $root 'GSCC.exe')}).Count -gt 0){throw 'Bitte das GSCC-Desktop-Fenster schließen und Setup erneut versuchen.'}
  Step 10 'Voraussetzungen prüfen …'
  $node=GetNode $deps.Checked
  $steamPath=if($cfg){[string]$cfg.steam}else{[IO.Path]::GetFullPath($steam.Text.Trim())}
  EnsureSteam $steamPath $deps.Checked
  Step 20 'Microsoft WebView2 Runtime prüfen …'
  foreach($name in @('GSCC.exe','GSCC_Stop.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')){
   if(-not (Test-Path -LiteralPath (Join-Path $src ('dist\'+$name)) -PathType Leaf)){throw 'Installationspaket unvollstaendig. Neues Setup aus derselben Quelle beziehen.'}
  }
  & (Join-Path $src 'desktop\InstallRuntime.ps1') -AllowDownload:$deps.Checked
  Step 30 'Programmdateien installieren. Spielstände werden nicht verändert …'
  New-Item -ItemType Directory -Force -Path $root | Out-Null
  # Marker first permits a resumed partial installation. Only distribution files are copied.
  if(-not $exists){Copy-Item -LiteralPath (Join-Path $src 'package.json') -Destination $pkg}
  & icacls.exe $root /inheritance:r /grant:r "*$($identity.User.Value):(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Ordnerberechtigungen konnten nicht gesetzt werden.'}
  foreach($folder in @('src','public','scripts','desktop','docs','third-party','installer')){
   $from=Join-Path $src $folder
   if(Test-Path -LiteralPath $from){$to=Join-Path $root $folder;New-Item -ItemType Directory -Path $to -Force|Out-Null;Get-ChildItem -LiteralPath $from -Force|Copy-Item -Destination $to -Recurse -Force}
  }
  foreach($file in @('package.json','README.md','README_DE.md','LICENSE','SECURITY.md','CONTRIBUTING.md','.gitignore','Start_GSCC.bat','Stop_GSCC.bat','GSCC_Uninstall.exe')){
   $from=Join-Path $src $file
   if(Test-Path -LiteralPath $from){Copy-Item -LiteralPath $from -Destination (Join-Path $root $file) -Force}
  }
  # On resume, config and opaque encryption key are read, never automatically replaced.
  Step 42 'Vorhandene Einstellungen übernehmen …'
  if($cfg){
   $passwordOutput=(& $node (Join-Path $root 'src\setup.mjs')|Out-String)
   if($LASTEXITCODE -ne 0){throw 'Vorhandene Konfiguration oder Schlüssel ungültig.'}
   if($reset.Checked){$passwordOutput=(& $node (Join-Path $root 'src\setup.mjs') --reset-password|Out-String);if($LASTEXITCODE -ne 0){throw 'Passwort-Zurücksetzung fehlgeschlagen.'}}
  }else{
   $passwordOutput=(& $node (Join-Path $root 'src\setup.mjs') $steamPath ([IO.Path]::GetFullPath($games.Text.Trim())) ([IO.Path]::GetFullPath($import.Text.Trim()))|Out-String)
   if($LASTEXITCODE -ne 0){throw 'Konfiguration fehlgeschlagen.'}
  }
  if($passwordOutput -match 'Passwort:'){
   $credentials=ConvertFrom-GsccSetupOutput -Output $passwordOutput
   try { Show-GsccCredentials -Owner $form -Url $credentials.Url -Password $credentials.Password }
   finally { $credentials=$null;$passwordOutput='' }
  }
  Step 60 'Vorkompiliertes Desktop-Programm installieren …'
  foreach($name in @('GSCC.exe','GSCC_Stop.exe','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')){
   Copy-Item -LiteralPath (Join-Path $src ('dist\'+$name)) -Destination (Join-Path $root $name) -Force
  }
  Step 85 'Windows-Verknüpfungen und Hintergrundbetrieb …'
  $shell=New-Object -ComObject WScript.Shell
  foreach($place in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('CommonPrograms'))){
   if($place -and (Test-Path -LiteralPath $place)){
    $lnk=$shell.CreateShortcut((Join-Path $place 'GameServer Control Center.lnk'))
    $lnk.TargetPath=Join-Path $root 'GSCC.exe';$lnk.WorkingDirectory=$root;$lnk.IconLocation=(Join-Path $root 'GSCC.exe')+',0';$lnk.Save()
   }
  }
  $reg='HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\GSCC'
  New-Item -Path $reg -Force|Out-Null
  New-ItemProperty $reg DisplayName -Value 'GameServer Control Center' -Force|Out-Null
  New-ItemProperty $reg DisplayVersion -Value '0.3.2' -Force|Out-Null
  New-ItemProperty $reg InstallLocation -Value $root -Force|Out-Null
  New-ItemProperty $reg DisplayIcon -Value (Join-Path $root 'GSCC.exe') -Force|Out-Null
  $uninstaller=Join-Path $root 'GSCC_Uninstall.exe'
  $uninstallCommand=if(Test-Path -LiteralPath $uninstaller){'"'+$uninstaller+'"'}else{'powershell.exe -NoProfile -File "'+(Join-Path $root 'desktop\Uninstall.ps1')+'"'}
  New-ItemProperty $reg UninstallString -Value $uninstallCommand -Force|Out-Null
  New-ItemProperty $reg NoModify -PropertyType DWord -Value 1 -Force|Out-Null
  if($auto.Checked){
   try{
    $cred=Get-Credential -UserName $identity.Name -Message 'Windows-Kennwort für 24/7 Startaufgabe (optional)'
    if($null -eq $cred -or $cred.UserName -ne $identity.Name){throw 'Kennworteingabe abgebrochen.'}
    $act=New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -NonInteractive -File "'+(Join-Path $root 'scripts\run.ps1')+'" -Node "'+$node+'"') -WorkingDirectory $root
    $trigger=New-ScheduledTaskTrigger -AtStartup
    $settings=New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew -StartWhenAvailable
    $pw=$cred.GetNetworkCredential().Password
    try{Register-ScheduledTask -TaskName 'GSCC-Manager' -Action $act -Trigger $trigger -Settings $settings -User $identity.Name -Password $pw -RunLevel Highest -Force|Out-Null}finally{$pw=$null;$cred=$null}
   }catch{[Windows.Forms.MessageBox]::Show('24/7-Startaufgabe nicht eingerichtet. Das Programm ist installiert und diese Einrichtung kann später wiederholt werden.','GSCC')|Out-Null}
  }
  if($task -and -not $auto.Checked -and @($task.Actions|Where-Object {$_.Arguments -match '(?i)-ExecutionPolicy\s+Bypass'}).Count -gt 0){
   [Windows.Forms.MessageBox]::Show('Eine alte GSCC-Startaufgabe mit abweichender Skriptrichtlinie wurde beibehalten, nicht ausgeführt. Bitte das Setup erneut öffnen und die 24/7-Startaufgabe ausdrücklich erneuern.','GSCC – Startaufgabe','OK','Warning')|Out-Null
  }
  Step 100 'Installation abgeschlossen.'
  $script:installed=$true
  [Windows.Forms.MessageBox]::Show("GSCC wurde installiert: $root\GSCC.exe`nStarte es über das Desktop- oder Startmenü-Symbol.`nDas Setup bleibt jederzeit wiederholbar.",'GSCC – Fertig','OK','Information')|Out-Null
  # Do not start the UI elevated from the installer; the desktop shortcut runs it normally.
  $script:working=$false;$form.Close()
 }catch{
  $status.Text='Installation nicht abgeschlossen. Setup kann wiederholt werden.'
  [Windows.Forms.MessageBox]::Show($_.Exception.Message,'GSCC Setup','OK','Error')|Out-Null
 }finally{$script:working=$false;$install.Enabled=$true;$cancel.Enabled=$true}
})
[void]$form.ShowDialog()
if($script:installed){exit 0}else{exit 2}
