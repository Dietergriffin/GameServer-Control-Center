// Technical details are retained in the instance event log. Never surface shell
// invocations, encoded arguments or PowerShell stack traces in status cards.
const clean=value=>String(value??'').replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim();
const limit=(value,n=160)=>value.length>n?value.slice(0,n-1)+'…':value;
const jobLabel=job=>({start:'Start',stop:'Stopp',restart:'Neustart',install:'Installation',update:'Update',firewall:'Firewall',backup:'Backup',restore:'Wiederherstellung',disable:'Überwachung', 'Watchdog-Neustart':'Watchdog-Neustart','Geplanter Neustart':'Geplanter Neustart'}[job]||job||'Aktion');
export function summarizeEvent(message){
 const full=String(message??'');const text=clean(full),hit=text.match(/^FEHLER\s+([^:]{1,60}):\s*(.*)$/i);const rawJob=hit?.[1],job=jobLabel(rawJob),details=hit?.[2]??text;
 const error=!!hit||/^(?:ERR(?:OR)?|Fehler)[:\s]/i.test(text);
 if(!text)return {severity:'info',code:'none',message:'Noch keine Ereignisse.'};
 if(error){
  if(/firewall|netfirewallrule|validatesetfailure.*action-variable|action-variable.*validatesetfailure/i.test(details))return {severity:'error',code:'firewall',message:'Firewall-Konfiguration fehlgeschlagen.',hint:'Firewall und Ports im Diagnose-Center prüfen.'};
  if(/Port belegt: (?:TCP|UDP) \d{1,5}/i.test(details))return {severity:'error',code:'port',message:limit(details.match(/Port belegt: (?:TCP|UDP) \d{1,5}/i)[0])+'.',hint:'Portbelegung im Diagnose-Center überprüfen.'};
  if(/SteamCMD.*(?:fehlt|Exitcode|keine bestätigte|bereits aktiv)/i.test(details))return {severity:'error',code:'steam',message:limit('SteamCMD: '+details.replace(/^SteamCMD\s*:?\s*/i,'')),hint:'SteamCMD-Log öffnen.'};
  if(/Windows-Hostscan|Hostscan fehlgeschlagen/i.test(details))return {severity:'error',code:'host',message:'Windows-Hostscan fehlgeschlagen.',hint:'Diagnose-Center öffnen.'};
  if(/Zuerst installieren|Serverdatei fehlt/.test(details))return {severity:'error',code:'missing',message:'Serverdateien fehlen. Installation prüfen.'};
  if(/Command failed:|powershell\.exe|CategoryInfo|FullyQualifiedErrorId|\b[A-Za-z0-9+/_-]{80,}={0,2}\b/i.test(details))return {severity:'error',code:'technical',message:job+' fehlgeschlagen.',hint:'Technische Details im GSCC-Ereignislog.'};
  return {severity:'error',code:'action',message:limit(job+' fehlgeschlagen: '+details),hint:'Details im GSCC-Ereignislog.'};
 }
 if(/übersprungen|deaktiviert|nicht verfügbar/i.test(text))return {severity:'warning',code:'notice',message:limit(text)};
 if(/Command failed:|powershell\.exe|CategoryInfo|FullyQualifiedErrorId|\b[A-Za-z0-9+/_-]{80,}={0,2}\b/i.test(text))return {severity:'warning',code:'technical',message:'Technisches Ereignis – Details im GSCC-Log.'};
 return {severity:/abgeschlossen|gestartet|registriert|erfolgreich/i.test(text)?'success':'info',code:'event',message:limit(text)};
}
// Raw child-process command strings can contain credentials. Keep stderr and
// error classification, but remove the invocation and serialized arguments.
export function detailForLog(message){return String(message??'').replace(/Command failed:[^\r\n]*/gi,'Befehl fehlgeschlagen (Argumente ausgeblendet)').replace(/\b[A-Za-z0-9+/_-]{80,}={0,2}\b/g,'[Lange Argumente ausgeblendet]');}
