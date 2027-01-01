# Windows PowerShell validation with mocked firewall cmdlets. No real firewall
# changes. Run explicitly from a Windows test environment.
$ErrorActionPreference='Stop'
$script:observed=@()
function Get-NetFirewallRule { param($Name,$ErrorAction) }
function Remove-NetFirewallRule { throw 'Unexpected removal in this fixture' }
function New-NetFirewallRule {
 param($Name,$DisplayName,$Group,$Direction,$Protocol,$LocalPort,$Action,$Profile)
 $script:observed += [PSCustomObject]@{Action=$Action;Protocol=$Protocol;Port=$LocalPort}
}
$hostScript=Join-Path (Split-Path -Parent $PSScriptRoot) 'scripts\host.ps1'
foreach($private in @($false,$true)){
 $spec=@{name='GSCC-11111111-1111-4111-8111-111111111111-TCP-7777';port=7777;protocol='TCP';private=$private}|ConvertTo-Json -Compress
 $encoded=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($spec))
 & $hostScript firewall $encoded
}
if($script:observed.Count -ne 2 -or $script:observed[0].Action -ne 'Allow' -or $script:observed[1].Action -ne 'Block'){throw 'Regression: firewall operation/permission mapping failed.'}
Write-Host 'PASS: public Allow and private Block use separate variables.'
