param([string]$Node='node.exe')
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location $root
$logs=Join-Path $root 'data\logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
& $Node (Join-Path $root 'src\server.mjs') *>> (Join-Path $logs 'manager.log')
exit $LASTEXITCODE
