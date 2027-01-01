param([switch]$AllowDownload)
$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
function HasRuntime {
 $id='{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
 foreach($base in @('HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients','HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients','HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients')){
  $v=Get-ItemPropertyValue -Path (Join-Path $base $id) -Name 'pv' -ErrorAction SilentlyContinue
  if($v -and $v -ne '0.0.0.0'){return $true}
 }
 return $false
}
if(HasRuntime){return}
if(-not $AllowDownload){throw 'Microsoft Edge WebView2 Runtime fehlt. Bitte beim offiziellen Microsoft-Anbieter installieren oder den Download im Setup erlauben.'}
$dir=Join-Path $env:TEMP ('GSCC-WebView2-'+[Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $dir | Out-Null
try {
 $file=Join-Path $dir 'MicrosoftEdgeWebview2Setup.exe'
 Invoke-WebRequest -UseBasicParsing -Uri 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $file
 $sig=Get-AuthenticodeSignature -LiteralPath $file
 if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'Microsoft Corporation'){throw 'Microsoft WebView2: Authenticode-Signatur ungültig. Installation abgebrochen.'}
 $proc=Start-Process -FilePath $file -ArgumentList '/silent /install' -PassThru -Wait
 if($proc.ExitCode -notin @(0,3010)){throw "WebView2 Runtime – Exitcode $($proc.ExitCode)"}
 if(-not (HasRuntime)){throw 'WebView2 Runtime wurde nach dem Setup nicht gefunden. Bitte Windows gegebenenfalls neu starten und das GSCC-Setup wiederholen.'}
}finally{
 if(Test-Path -LiteralPath $dir){Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue}
}
