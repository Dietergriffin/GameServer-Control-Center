param([ValidateSet('scan','firewall')][string]$Operation,[string]$Spec='')
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[System.Text.Encoding]::UTF8
if($Operation -eq 'scan'){
 $procs=@(Get-CimInstance Win32_Process | Where-Object ExecutablePath | ForEach-Object { @{pid=$_.ProcessId;exe=$_.ExecutablePath;command=$_.CommandLine;memory=[long]$_.WorkingSetSize} })
 $ports=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | ForEach-Object { @{port=$_.LocalPort;protocol='TCP';pid=$_.OwningProcess} })+@(Get-NetUDPEndpoint -ErrorAction SilentlyContinue | ForEach-Object { @{port=$_.LocalPort;protocol='UDP';pid=$_.OwningProcess} })
 $rules=@(Get-NetFirewallRule -Name 'GSCC-*' -ErrorAction SilentlyContinue | ForEach-Object { @{name=$_.Name;enabled=[string]$_.Enabled;action=[string]$_.Action} })
 $disks=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object { @{drive=$_.DeviceID;free=$_.FreeSpace;size=$_.Size} })
 @{processes=$procs;ports=$ports;rules=$rules;disks=$disks} | ConvertTo-Json -Depth 6 -Compress
}else{
 $v=ConvertFrom-Json ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Spec)))
 if($v.name -notmatch '^GSCC-[a-f0-9-]{36}-(TCP|UDP)-[0-9]{4,5}$' -or $v.port -lt 1024 -or $v.port -gt 65535 -or $v.protocol -notin @('TCP','UDP')){throw 'Invalid firewall spec'}
 $ruleAction=if($v.private){'Block'}else{'Allow'}
 $old=Get-NetFirewallRule -Name $v.name -ErrorAction SilentlyContinue
 if($old){$old|Remove-NetFirewallRule}
 New-NetFirewallRule -Name $v.name -DisplayName $v.name -Group 'GameServer Control Center' -Direction Inbound -Protocol $v.protocol -LocalPort $v.port -Action $ruleAction -Profile Any | Out-Null
}
