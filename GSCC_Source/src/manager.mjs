import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {catalog,portsFor,steamArgs,launchArgs,defaults,addCandidate} from './catalog.mjs';
import {atomic,read,id,check,string,makeSettings,reserve,schedule,due,secretBox,safeName,redact} from './core.mjs';
import * as host from './windows.mjs';
import {summarizeEvent,detailForLog} from './events.mjs';
import {expansionCatalog} from './expansion-catalog.mjs';
import {sat,pal,fingerprint,configurePal,palSecret} from './game-api.mjs';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function summarizeExisting(v){const next=summarizeEvent(v.message);return {...next,severity:['error','warning','info','success'].includes(v.severity)?v.severity:next.severity,code:typeof v.code==='string'&&/^[a-z-]{1,30}$/.test(v.code)?v.code:next.code,hint:typeof v.hint==='string'?v.hint.slice(0,160):next.hint};}
export class Manager{
 constructor(root,config,adapter=host){this.root=root;this.config=config;this.host=adapter;this.file=path.join(root,'data','instances.json');this.box=secretBox(fs.readFileSync(path.join(root,'data','key')));this.customFile=path.join(root,"data","custom-catalog.json");this.custom=fs.existsSync(this.customFile)?read(this.customFile):[];for(const c of this.custom)addCandidate(c.app,c.name,c.cover);this.items=fs.existsSync(this.file)?read(this.file):[];this.busy=new Map();this.snapshot=null;this.lastScan=0;this.scanError='Noch kein Hostscan';this.jobs={};this.discovery={found:[],checked:0};this.steamBusy=false;this.ticking=false;this.audit=this.items.filter(x=>x.lastEventInfo&&x.lastEventTime&&Number.isFinite(Date.parse(x.lastEventTime))).map(x=>({time:x.lastEventTime,id:x.id,name:x.name,...summarizeExisting(x.lastEventInfo)})).sort((a,b)=>a.time.localeCompare(b.time)).slice(-100);this.cpuUsage=null;this.cpuLast=cpuSample();const boot=Date.now()-os.uptime()*1000;let bootFile=path.join(root,'data','boot.json');let previous=fs.existsSync(bootFile)?read(bootFile).boot:0;if(Math.abs(boot-previous)>120000){for(const x of this.items){x.desired=!!x.autoStart;x.failures=[];x.retryAfter=Date.now()+20000;}this.save();atomic(bootFile,{boot});}}
 save(){atomic(this.file,this.items);}
 get(i){let s=this.items.find(x=>x.id===i);check(s,'Instanz nicht gefunden');return s;}
 secrets(s){return this.box.open(s.secrets);}
 settings(s){return {...s.settings,...this.secrets(s).settings};}
 log(s,msg){let secret=this.secrets(s);const safe=redact(msg,[secret.token,secret.admin,...Object.values(secret.settings||{})]);const event=summarizeEvent(safe),line=new Date().toISOString()+' '+detailForLog(safe)+'\n';fs.mkdirSync(path.join(this.root,'data','logs'),{recursive:true});fs.appendFileSync(path.join(this.root,'data','logs',s.id+'.events.log'),line);s.lastEvent=event.message;s.lastEventInfo=event;s.lastEventTime=new Date().toISOString();this.audit.push({time:s.lastEventTime,id:s.id,name:s.name,...event});if(this.audit.length>100)this.audit.shift();}
 async scan(){try{this.snapshot=await this.host.scan();this.lastScan=Date.now();this.scanError='';let cpu=cpuSample(),total=cpu.total-this.cpuLast.total;this.cpuUsage=total>0?Math.round(100*(1-(cpu.idle-this.cpuLast.idle)/total)):0;this.cpuLast=cpu;return this.snapshot;}catch(e){if(this.scanError!==e.message){const dir=path.join(this.root,'data','logs');fs.mkdirSync(dir,{recursive:true});fs.appendFileSync(path.join(dir,'host.events.log'),new Date().toISOString()+' '+detailForLog(redact(e.message))+'\n');}this.scanError=e.message;throw Error('Hostscan fehlgeschlagen: '+e.message);}}
 isRunning(s,snap=this.snapshot){return !!snap&&this.host.matches(s,snap).length>0;}
 logPath(s,type='game'){return path.join(this.root,'data','logs',s.id+'.'+type+'.log');}
 installed(s){const c=catalog[s.game];return c.downloadOnly?!!s.downloaded&&fs.existsSync(s.dir):!!c.exe&&fs.existsSync(path.join(s.dir,c.exe));}
 addCustom(input){const app=Number(input.app),cover=input.cover?Number(input.cover):app,name=string(input.name,100).trim();check(!Object.values(catalog).some(c=>c.app===app),"App-ID bereits im Katalog");check(this.custom.length<2000,"Kataloglimit erreicht");const key=addCandidate(app,name,cover);this.custom.push({app,name,cover});atomic(this.customFile,this.custom);return {key};}
 importCatalog(input){check(Array.isArray(input.entries)&&input.entries.length<=500,"Maximal 500 Einträge je Import");let added=0,skipped=0;
 for(const row of input.entries){try{let app=Number(row.app??row.appid),name=string(row.name,100).trim(),cover=row.cover?Number(row.cover):app;if(Object.values(catalog).some(c=>c.app===app)||!/(dedicated\s*server|server\s*dedicated|dedicated\s*host)/i.test(name)||this.custom.length>=2000){skipped++;continue;}addCandidate(app,name,cover);this.custom.push({app,name,cover});added++;}catch{skipped++;}}
 atomic(this.customFile,this.custom);return {added,skipped};}
 public(s){let {secrets,...rest}=s;let running=this.isRunning(s),fresh=Date.now()-this.lastScan<90000&&!this.scanError;const event=s.lastEventInfo&&typeof s.lastEventInfo.message==='string'?summarizeExisting(s.lastEventInfo):summarizeEvent(s.lastEvent);return {...rest,lastEvent:event.message,lastEventInfo:event,downloadOnly:!!catalog[s.game].downloadOnly,status:this.busy.get(s.id)||(!fresh?'unknown':running?'running':this.installed(s)?'offline':'not-installed'),running:fresh?running:null,ramBytes:fresh&&this.snapshot?this.host.matches(s,this.snapshot).reduce((a,p)=>a+Number(p.memory||0),0):null,hasApi:!!(this.secrets(s).token&&this.secrets(s).pin||s.game==='palworld'&&this.secrets(s).admin),settings:{...s.settings,...Object.fromEntries(catalog[s.game].fields.filter(f=>f.type==='secret').map(f=>[f.key,'']))}};}
 view(){let total=os.totalmem(),free=os.freemem();return {instances:this.items.map(s=>this.public(s)),host:{name:os.hostname(),platform:os.platform(),cpu:os.cpus().length,cpuUsage:this.cpuUsage,ram:total,used:total-free,uptime:os.uptime(),disks:this.snapshot?.disks??[],lastScan:this.lastScan,error:this.scanError?'Windows-Hostscan fehlgeschlagen. Diagnose-Center öffnen.':'',steam:fs.existsSync(this.config.steam)},discovery:{...this.discovery,error:this.discovery.error?'Serversuche fehlgeschlagen. Hostdiagnose öffnen.':undefined,found:this.discovery.found.map(x=>({...x,running:this.snapshot?this.isRunning(x):x.running,managed:this.items.some(s=>host.norm(s.dir)===host.norm(x.dir))}))},audit:this.audit,catalog,expansion:expansionCatalog};}
 async exclusive(s,job,fn){check(!this.busy.has(s.id),'Instanz ist beschäftigt');this.busy.set(s.id,job);try{const r=await fn();this.log(s,job+' abgeschlossen');return r;}catch(e){this.log(s,'FEHLER '+job+': '+e.message);throw e;}finally{this.busy.delete(s.id);this.save();}}
 async create(input){
  const game=input.game;check(Object.hasOwn(catalog,game),'Unbekanntes Spiel');check(catalog[game].branches.includes(input.branch||'public'),'Ungültiger Versionszweig');let name=string(input.name||catalog[game].name,60).trim();check(name,'Name erforderlich');
  if(game==='satisfactory')check(!this.items.some(s=>s.game===game),'Nur eine Satisfactory-Instanz pro Windows-Profil in dieser Version');
  let candidate=input.importKey?this.discovery.found.find(x=>x.key===input.importKey&&x.game===game):null;
  if(input.importKey){check(candidate,'Suche erneut ausführen');check(game==='satisfactory','Import für dieses Spiel noch nicht freigegeben');}
  let instanceId=id(),dir=candidate?candidate.dir:path.join(this.config.games,safeName(name)+'-'+instanceId.slice(0,8));
  check(!this.items.some(s=>host.norm(s.dir)===host.norm(dir)),'Pfad bereits verwaltet');
  const snap=await this.scan(),fake={game,dir};let processes=this.host.matches(fake,snap),pids=new Set(processes.map(x=>x.pid));let occupied=[...snap.ports.filter(p=>!pids.has(p.pid)),...this.items.flatMap(x=>portsFor(x.game,x.ports))];
  const ports=reserve(game,input.ports||{},occupied);
  if(candidate&&processes.length){check(snap.ports.some(p=>pids.has(p.pid)&&p.port===ports.game),'Laufende Instanz verwendet anderen Game-Port. Korrekte Ports eintragen.');}
  let settings=makeSettings(game,input.settings||{});let secret={settings:{}};for(let f of catalog[game].fields.filter(f=>f.type==='secret')){secret.settings[f.key]=settings[f.key];delete settings[f.key];}
  if(game==='palworld')secret.admin=palSecret();
  let s={id:instanceId,game,name,branch:input.branch||'public',dir,ports,settings,secrets:this.box.seal(secret),imported:!!candidate,keepImportedMax:!!candidate,desired:false,watchdog:!catalog[game].downloadOnly,autoStart:false,firewall:!catalog[game].downloadOnly&&input.firewall!==false,schedule:schedule(),lastSlot:'',failures:[],retryAfter:0,created:new Date().toISOString(),lastEvent:'Erstellt'};
  this.items.push(s);this.save();this.log(s,candidate?'Bestehende Installation registriert; keine Spieldateien geändert':'Neue Instanz registriert');return this.public(s);
 }
 async discover(){
  check(!this.discovery.running,'Suche läuft bereits');this.discovery={running:true,checked:0,found:[]};
  try{const snap=await this.scan();let roots=snap.disks.map(x=>x.drive+path.sep);let found=await this.host.discover(snap,roots,[this.config.importSat,this.config.games,path.dirname(this.config.steam)],n=>this.discovery.checked=n);this.discovery={...found,found:found.found.map(x=>({...x,key:id(),managed:this.items.some(s=>host.norm(s.dir)===host.norm(x.dir))})),running:false};return this.discovery;}catch(e){this.discovery={running:false,checked:0,found:[],error:e.message};throw e;}
 }
 async edit(original,input){return this.exclusive(original,'Einstellungen',async()=>{let s=structuredClone(original);
  check(typeof input==='object'&&input,'Ungültige Einstellungen');if(catalog[s.game].downloadOnly)check(!input.watchdog&&!input.autoStart&&!input.firewall&&!input.schedule?.times?.length,'SteamCMD-Kandidat ohne verwalteten Startadapter');const snap=await this.scan(),running=this.isRunning(s,snap);
  if(input.name!==undefined){let name=string(input.name,60).trim();check(name,'Name erforderlich');s.name=name;}
  if(input.branch!==undefined&&input.branch!==s.branch){check(!running,'Versionswechsel nur bei gestopptem Server');check(catalog[s.game].branches.includes(input.branch),'Ungültiger Zweig');s.branch=input.branch;s.needsUpdate=true;}
  if(input.settings){check(!running,'Startparameter/Dateieinstellungen nur offline ändern. Satisfactory-Live-Optionen separat.');let old=this.settings(s),values=makeSettings(s.game,input.settings,old),secret=this.secrets(s);secret.settings={};for(const f of catalog[s.game].fields.filter(f=>f.type==='secret')){secret.settings[f.key]=values[f.key];delete values[f.key];}s.settings=values;s.secrets=this.box.seal(secret);s.keepImportedMax=false;}
  for(let k of ['watchdog','autoStart','firewall'])if(typeof input[k]==='boolean')s[k]=input[k];
  if(input.schedule!==undefined){let plan=schedule(input.schedule);check(catalog[s.game].safeStop||plan.times.length===0,'Kein sicherer automatischer Stopp für dieses Spiel');s.schedule=plan;}
  if(input.resetWatchdog){s.failures=[];s.retryAfter=0;}
  if(input.watchdog===true&&running)s.desired=true;
  Object.assign(original,s);this.save();return this.public(original);
 });}
 async connectSat(s,body){return this.exclusive(s,'API verbinden',async()=>{
  check(s.game==='satisfactory','Nur Satisfactory');await this.connectedPort(s,'game');const pin=await fingerprint(s.ports.game);
  check(body.pin===pin,'Zertifikat zuerst prüfen und bestätigen');const token=string(body.token,4096);check(token.length>=8,'API Token fehlt');
  const sec={...this.secrets(s),pin,token};await sat(s,sec,'GetServerOptions');s.secrets=this.box.seal(sec);this.save();return {connected:true};
 });}
 async connectedPort(s,key){let snap=await this.scan();let pids=new Set(this.host.matches(s,snap).map(p=>p.pid));check(snap.ports.some(p=>pids.has(p.pid)&&p.port===s.ports[key]&&p.protocol==='TCP'),'API-Port gehört keinem erkannten Serverprozess');}
 async live(s,input){return this.exclusive(s,'Live-Einstellungen',async()=>{
  check(s.game==='satisfactory','Nur Satisfactory');await this.connectedPort(s,'game');let sec=this.secrets(s);
  if(input){if(input.name!==undefined)await sat(s,sec,'RenameServer',{serverName:string(input.name,60)});
   if(input.password!==undefined)await sat(s,sec,'SetClientPassword',{password:string(input.password,200)});
   let updated={};if(typeof input.pause==='boolean')updated['FG.DSAutoPause']=input.pause?'True':'False';if(typeof input.saveDisconnect==='boolean')updated['FG.DSAutoSaveOnDisconnect']=input.saveDisconnect?'True':'False';if(input.interval!==undefined){check(Number.isInteger(input.interval)&&input.interval>=60&&input.interval<=3600,'Intervall 60–3600 Sekunden');updated['FG.AutosaveInterval']=String(input.interval);}
   if(Object.keys(updated).length)await sat(s,sec,'ApplyServerOptions',{updatedServerOptions:updated});
  }return sat(s,sec,'GetServerOptions');
 });}
 async players(s){const sec=this.secrets(s);try{
  if(s.game==='satisfactory'){await this.connectedPort(s,'game');let r=await sat(s,sec,'QueryServerState');let v=r.serverGameState??r.ServerGameState;return Number.isInteger(v?.numConnectedPlayers)?v.numConnectedPlayers:Number.isInteger(v?.NumConnectedPlayers)?v.NumConnectedPlayers:null;}
  if(s.game==='palworld'){await this.connectedPort(s,'api');let r=await pal(s,sec,'players');return Array.isArray(r.players)?r.players.length:null;}
 }catch{}return null;}
 async performInstall(s){check(catalog[s.game].login!=='account','Steam-Konto nötig; SteamCMD Anmeldung wird bewusst nicht automatisiert.');let snap=await this.scan();check(!this.isRunning(s,snap),'Server muss gestoppt sein');check(!this.steamBusy&&!snap.processes.some(p=>host.norm(p.exe)===host.norm(this.config.steam)),'SteamCMD bereits aktiv');check(fs.existsSync(this.config.steam),'SteamCMD fehlt');this.steamBusy=true;
 try{check(!fs.existsSync(s.dir)||fs.statSync(s.dir).isDirectory(),'Installationspfad ungültig');fs.mkdirSync(s.dir,{recursive:true});let log=this.logPath(s,'steam');fs.mkdirSync(path.dirname(log),{recursive:true});if(fs.existsSync(log))fs.copyFileSync(log,log+'.previous');fs.writeFileSync(log,'');let start=0;await this.host.install(this.config.steam,steamArgs(s,s.dir),log);
 let output=tail(log,500000);check(output.includes("Success! App '"+catalog[s.game].app+"'")||output.includes('Success! App "'+catalog[s.game].app+'"'),'SteamCMD hat keine bestätigte erfolgreiche Installation gemeldet. Log prüfen.');check(fs.statSync(log).size>start,'SteamCMD-Log fehlt');if(catalog[s.game].downloadOnly){s.downloaded=true;}else{check(fs.existsSync(path.join(s.dir,catalog[s.game].exe)),'Serverdatei fehlt');}s.needsUpdate=false;
 }finally{this.steamBusy=false;}
 }
 async performStart(s){
  check(!catalog[s.game].downloadOnly,"Kein freigegebener Startadapter für dieses Spiel");
  const snap=await this.scan();check(!this.isRunning(s,snap),'Server läuft bereits');check(!s.needsUpdate,'Versionswechsel: zuerst Update ausführen');check(!this.steamBusy&&!snap.processes.some(p=>host.norm(p.exe)===host.norm(this.config.steam)),'SteamCMD aktiv, Start gesperrt');
  const exe=path.join(s.dir,catalog[s.game].exe);check(fs.existsSync(exe),'Zuerst installieren');
  for(const p of portsFor(s.game,s.ports))check(!snap.ports.some(x=>x.protocol===p.protocol&&x.port===p.port),'Port belegt: '+p.protocol+' '+p.port);
  const settings=this.settings(s),sec=this.secrets(s);
  if(s.game==='valheim')check(settings.password?.length>=5,'Valheim benötigt ein Passwort mit mindestens 5 Zeichen');
  if(s.game==='palworld')check(s.firewall,'Palworld benötigt die verwaltete Firewall zum Schutz der lokalen Admin-API');
  if(s.firewall)await this.host.firewall(s);
  if(s.game==='palworld')configurePal(s,settings,sec);
  if(s.game==='enshrouded'){let f=path.join(s.dir,'enshrouded_server.json'),v=fs.existsSync(f)?read(f):{};if(fs.existsSync(f))fs.copyFileSync(f,f+'.gscc-previous');atomic(f,{...v,name:s.name,saveDirectory:'./savegame',logDirectory:'./logs',ip:'0.0.0.0',queryPort:s.ports.query,slotCount:settings.maxPlayers,enableVoiceChat:settings.voice,enableTextChat:settings.chat});}
  let args=launchArgs(s,s.dir,settings);if(s.keepImportedMax)args=args.filter(a=>!a.includes('MaxPlayers='));
  let p=this.host.background(exe,args,s.dir,this.logPath(s),s.game==='valheim'?{SteamAppId:'892970'}:s.game==='vrising'?{SteamAppId:'1604030'}:{});await new Promise((ok,no)=>{p.once('spawn',ok);p.once('error',no);});
  s.desired=true;s.startedAt=Date.now();s.retryAfter=Date.now()+90000;this.save();this.log(s,'Serverprozess gestartet; Verfügbarkeit wird geprüft');
 }
 async performStop(s){
  let snap=await this.scan();if(!this.isRunning(s,snap)){s.desired=false;return;}
  check(catalog[s.game].safeStop,'Sicheres Stoppen nicht implementiert. Im Spiel/Serverkonsole herunterfahren; alternativ Watchdog deaktivieren.');
  const sec=this.secrets(s);let was=s.desired;s.desired=false;this.save();
  try{if(s.game==='satisfactory'){await this.connectedPort(s,'game');await sat(s,sec,'Shutdown');}
  else {await this.connectedPort(s,'api');await pal(s,sec,'save',{});await pal(s,sec,'shutdown',{waittime:10,message:'GSCC: Server wird heruntergefahren.'});}
  for(let i=0;i<24;i++){await delay(2500);if(!this.isRunning(s,await this.scan()))return;}
  throw Error('Server hat sich nicht beendet; kein erzwungenes Beenden.');
  }catch(e){s.desired=was;throw e;}
 }
 locations(s){
  if(s.game==='satisfactory'){let base=path.join(process.env.LOCALAPPDATA||os.homedir(),'FactoryGame','Saved');return [{name:'profile-saved',dir:base},{name:'install-saved',dir:path.join(s.dir,'FactoryGame','Saved')}];}
  if(s.game==='palworld')return [{name:'pal-saved',dir:path.join(s.dir,'Pal','Saved')}];
  if(s.game==='rust')return [{name:'rust-world',dir:path.join(s.dir,'server','gscc')}];
  if(s.game==='valheim')return [{name:'valheim-world',dir:path.join(s.dir,'gscc-world')}];
  if(s.game==='vrising')return [{name:'vrising-world',dir:path.join(s.dir,'gscc-world')}];
  if(s.game==='enshrouded')return [{name:'enshrouded-world',dir:path.join(s.dir,'savegame')}];
  return [];
 }
 async backup(s){
  check(!this.isRunning(s,await this.scan()),'Backup nur offline (konsistenter Spielstand)');let parts=this.locations(s).filter(x=>fs.existsSync(x.dir));check(parts.length,'Keine Spieldaten gefunden');let b=id(),dest=path.join(this.root,'data','backups',s.id,b);fs.mkdirSync(dest,{recursive:true});
  try{for(let p of parts)await fs.promises.cp(p.dir,path.join(dest,p.name),{recursive:true,filter:src=>!fs.lstatSync(src).isSymbolicLink()});atomic(path.join(dest,'meta.json'),{id:b,time:new Date().toISOString(),parts:parts.map(p=>p.name)});return b;}catch(e){await fs.promises.rm(dest,{recursive:true,force:true});throw e;}
 }
 backups(s){let dir=path.join(this.root,'data','backups',s.id);if(!fs.existsSync(dir))return [];return fs.readdirSync(dir).flatMap(x=>{try{return [read(path.join(dir,x,'meta.json'))];}catch{return [];}});}
 async restore(s,b){check(!this.isRunning(s,await this.scan()),'Server erst stoppen');check(/^[a-f0-9-]{36}$/.test(b),'Ungültiges Backup');let dir=path.join(this.root,'data','backups',s.id,b),meta=read(path.join(dir,'meta.json'));for(let p of this.locations(s).filter(x=>meta.parts.includes(x.name))){let tmp=p.dir+'.gscc-restore-'+id(),old=p.dir+'.gscc-before-'+id();fs.mkdirSync(path.dirname(p.dir),{recursive:true});await fs.promises.cp(path.join(dir,p.name),tmp,{recursive:true,filter:src=>!fs.lstatSync(src).isSymbolicLink()});if(fs.existsSync(p.dir))fs.renameSync(p.dir,old);try{fs.renameSync(tmp,p.dir);}catch(e){if(fs.existsSync(old))fs.renameSync(old,p.dir);throw e;}}}
 async action(s,act,body={}){
  return this.exclusive(s,act,async()=>{
   if(act==='install'||act==='update'){await this.performInstall(s);return;}
   if(act==='start'){s.failures=[];await this.performStart(s);return;}
   if(act==='stop'){await this.performStop(s);return;}
   if(act==='restart'){await this.performStop(s);await this.performStart(s);return;}
   if(act==='firewall'){await this.host.firewall(s);return;}
   if(act==='backup'){return this.backup(s);}
   if(act==='restore'){return this.restore(s,body.backup);}
   if(act==='disable'){s.desired=false;s.watchdog=false;this.save();return;}
   throw Error('Unbekannte Aktion');
  });
 }
 diagnostic(s){let fresh=Date.now()-this.lastScan<90000&&!this.scanError, snap=this.snapshot,run=this.isRunning(s),pids=new Set(snap?this.host.matches(s,snap).map(p=>p.pid):[]);let checks=[{name:'Windows-Hostscan',ok:fresh,detail:fresh?'Aktuell':'Nicht verfügbar'},{name:'SteamCMD',ok:fs.existsSync(this.config.steam),detail:'Pfadprüfung'},{name:'Serverprogramm',ok:this.installed(s),detail:catalog[s.game].downloadOnly?'SteamCMD-Downloadstatus (kein Startadapter)':'Installationsprüfung'},{name:'Watchdog',ok:s.watchdog&&s.failures.length<3,detail:s.failures.length>=3?'Crash-Limit erreicht':s.watchdog?'Aktiv':'Deaktiviert'}];
 for(let p of portsFor(s.game,s.ports)){let conflict=snap?.ports.some(x=>x.port===p.port&&x.protocol===p.protocol&&!pids.has(x.pid));checks.push({name:p.protocol+' '+p.port,ok:fresh&&!conflict,detail:conflict?'Fremdbelegung':run?(snap?.ports.some(x=>x.port===p.port&&x.protocol===p.protocol&&pids.has(x.pid))?'Server lauscht':'Noch kein Listener'):'Keine Fremdbelegung'});if(s.firewall)checks.push({name:'Firewall '+p.protocol+' '+p.port,ok:!!snap?.rules.some(x=>x.name===this.host.ruleName(s,p)&&x.enabled==='True'&&x.action===(p.private?'Block':'Allow')),detail:p.private?'Private API: Blockregel':'Verwaltete Freigabe'});}
 checks.push({name:'Sicherer Stopp',ok:catalog[s.game].safeStop&&(s.game==='palworld'||!!this.secrets(s).token),detail:'Spielabhängig; Windows-Livetest ausstehend'});return checks;
 }
 async tick(){
  if(this.ticking)return;this.ticking=true;
  try{let snap=await this.scan();for(let s of this.items){if(this.busy.has(s.id)||catalog[s.game].downloadOnly)continue;let running=this.isRunning(s,snap),now=Date.now();
   if(running){s.observedSince ||= now;if(now-s.observedSince>15*60000&&s.failures.length){s.failures=[];this.save();}}else s.observedSince=0;
   let slot=due(s);if(slot){s.lastSlot=slot;this.save();if(!running){this.log(s,'Zeitplan übersprungen: Server offline');continue;}try{await this.exclusive(s,'Geplanter Neustart',async()=>{
      if(s.schedule.onlyEmpty){let n=await this.players(s);check(n===0,'Spielerzahl nicht null oder unbekannt; Neustart übersprungen');}
      await this.performStop(s);if(s.schedule.backup)await this.backup(s);if(s.schedule.update)await this.performInstall(s);await this.performStart(s);
   });}catch{}continue;}
   if(!running&&s.desired&&s.watchdog&&now>=s.retryAfter&&s.failures.length<3){s.failures=s.failures.filter(t=>now-t<15*60000);s.failures.push(now);s.retryAfter=now+Math.max(90000,s.failures.length*60000);this.save();try{await this.exclusive(s,'Watchdog-Neustart',()=>this.performStart(s));}catch{}}
  }}catch{}finally{this.ticking=false;this.save();}
 }
}
export function tail(file,max=100000){if(!fs.existsSync(file))return '';let fd=fs.openSync(file,'r');try{let size=fs.fstatSync(fd).size,n=Math.min(size,max),b=Buffer.alloc(n);fs.readSync(fd,b,0,n,size-n);return b.toString('utf8');}finally{fs.closeSync(fd);}}

function cpuSample(){let total=0,idle=0;for(let c of os.cpus()){idle+=c.times.idle;total+=Object.values(c.times).reduce((a,b)=>a+b,0);}return {total,idle};}
