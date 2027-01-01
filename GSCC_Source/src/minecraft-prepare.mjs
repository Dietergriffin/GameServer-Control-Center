import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';
import {Readable,Transform} from 'node:stream';import {pipeline} from 'node:stream/promises';
import {check,atomic} from './core.mjs';
import {getPackVersion,packVersions} from './modrinth.mjs';
import {curseForgeServerFiles,curseForgeFile,curseForgeAvailable} from './curseforge.mjs';
const hosts=new Set(['cdn.modrinth.com','piston-meta.mojang.com','piston-data.mojang.com','meta.fabricmc.net','edge.forgecdn.net','media.forgecdn.net','mediafilez.forgecdn.net','mediafiles.forgecdn.net','launchermeta.mojang.com']);
function urlOK(value){const u=new URL(value);check(u.protocol==='https:'&&hosts.has(u.hostname)&&!u.port&&!u.username&&!u.password,'Downloadquelle nicht freigegeben: '+u.hostname);return u;}
async function request(url,fetcher=fetch){let u=urlOK(url);for(let n=0;n<4;n++){let r=await fetcher(u,{headers:{'User-Agent':'GSCC/0.3.2'},redirect:'manual',signal:AbortSignal.timeout(600000)});if([301,302,303,307,308].includes(r.status)){u=urlOK(new URL(r.headers.get('location'),u));continue;}check(r.ok,'Download fehlgeschlagen: HTTP '+r.status);return r;}throw Error('Zu viele Weiterleitungen');}
async function json(url){return (await request(url)).json();}
export async function download(url,file,hash,algorithm='sha512',size=0,onBytes=()=>{},fetcher=fetch,max=2*1024**3){
 if(hash)check(new RegExp('^[a-f0-9]{'+({sha512:128,sha1:40,sha256:64}[algorithm])+'}$','i').test(hash),'Ungültige Prüfsumme');
 check(Number.isSafeInteger(size)&&size>=0&&size<=max,'Datei zu groß');
 const r=await request(url,fetcher),h=crypto.createHash(algorithm);let received=0;
 const t=new Transform({transform(chunk,enc,cb){received+=chunk.length;if(received>max||(size&&received>size))return cb(Error('Dateigröße überschritten'));h.update(chunk);onBytes(chunk.length);cb(null,chunk);}});
 fs.mkdirSync(path.dirname(file),{recursive:true});
 check(!fs.existsSync(file),'Zieldatei existiert');
 try{await pipeline(Readable.fromWeb(r.body),t,fs.createWriteStream(file,{flags:'wx'}));check(!size||received===size,'Dateigröße stimmt nicht');let digest=h.digest('hex');check(!hash||digest.toLowerCase()===hash.toLowerCase(),'Prüfsumme stimmt nicht');return {size:received,hash:digest};}catch(e){if(e.code!=='EEXIST')try{fs.unlinkSync(file);}catch{}throw e;}
}
export function safeRelative(raw){
 check(typeof raw==='string'&&raw.length>0&&raw.length<=220&&!/[\\:\x00-\x1f<>|"*?]/.test(raw)&&!raw.startsWith('/'),'Unsicherer Paketpfad');
 let parts=raw.split('/');check(parts.every(p=>p&&p!=='.'&&p!=='..'&&!p.endsWith('.')&&!p.endsWith(' ')&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p)),'Unsicherer Paketpfad');
 check(!/\.(exe|com|bat|cmd|ps1|vbs|vbe|jse|msi|lnk|url|dll|scr|reg|hta|cpl|sys|wsf|wsh|pif)$/i.test(raw),'Ausführbare Datei im Paket – manuelle Prüfung nötig');
 return parts.join(path.sep);
}
export function archiveEntries(buf){
 check(Buffer.isBuffer(buf)&&buf.length>=22,'Ungültiges ZIP');
 let end=-1;for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--)if(buf.readUInt32LE(i)===0x06054b50&&i+22+buf.readUInt16LE(i+20)===buf.length){end=i;break;}
 check(end>=0,'ZIP-Verzeichnis fehlt');let n=buf.readUInt16LE(end+10),off=buf.readUInt32LE(end+16),centralSize=buf.readUInt32LE(end+12);
 check(buf.readUInt16LE(end+4)===0&&buf.readUInt16LE(end+6)===0&&n<=10000&&off+centralSize<=end,'ZIP-Format nicht unterstützt');
 let result=new Map(),uncompressed=0;
 for(let i=0;i<n;i++){
  check(off+46<=end&&buf.readUInt32LE(off)===0x02014b50,'ZIP-Eintrag ungültig');
  let flags=buf.readUInt16LE(off+8),method=buf.readUInt16LE(off+10),compressed=buf.readUInt32LE(off+20),size=buf.readUInt32LE(off+24),nameLen=buf.readUInt16LE(off+28),extra=buf.readUInt16LE(off+30),comment=buf.readUInt16LE(off+32),attrs=buf.readUInt32LE(off+38),local=buf.readUInt32LE(off+42);
  check(off+46+nameLen+extra+comment<=end&&!(flags&1)&&[0,8].includes(method)&&((attrs>>>16)&0xf000)!==0xa000,'ZIP-Eintrag nicht unterstützt');
  let name=buf.subarray(off+46,off+46+nameLen).toString('utf8');off+=46+nameLen+extra+comment;
  if(name.endsWith('/'))continue;
  safeRelative(name);check(!result.has(name.toLowerCase()),'Doppelter ZIP-Pfad');
  check(size<=128*1024**2&&(uncompressed+=size)<=512*1024**2,'ZIP entpackt zu groß');
  check(local+30<=end&&buf.readUInt32LE(local)===0x04034b50,'ZIP-Header fehlt');
  let start=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28);
  check(start+compressed<=end,'ZIP-Daten ungültig');
  result.set(name.toLowerCase(),{name,read(){let input=buf.subarray(start,start+compressed),out=method===0?input:zlib.inflateRawSync(input,{maxOutputLength:Math.max(1,size)});check(out.length===size,'ZIP-Dateigröße stimmt nicht');return out;}});
 }
 return result;
}
const versionOK=v=>typeof v==='string'&&/^[0-9][0-9A-Za-z._+-]{0,40}$/.test(v);
function freshDir(base){fs.mkdirSync(base,{recursive:true});check(!fs.lstatSync(base).isSymbolicLink(),'Verknüpfter Zielordner nicht erlaubt');return fs.mkdtempSync(path.join(base,'MC-'));}
export function newerRelease(item,versions){
 return versions.filter(x=>x.channel==='release'&&x.id!==item.version&&Date.parse(x.date)>Date.parse(item.date)&&(!item.gameVersion||x.gameVersions.includes(item.gameVersion))&&(!item.loader||x.loaders.includes(item.loader))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0]||null;
}
export class MinecraftPrep {
 constructor(root,cfg){this.base=path.join(root,'data','minecraft-downloads');this.file=path.join(root,'data','minecraft-preparations.json');this.items=[];this.job=null;this.lock=path.join(root,'data','pack-download.active');this.lastCheck=0;try{fs.unlinkSync(this.lock);}catch{}try{const d=JSON.parse(fs.readFileSync(this.file,'utf8'));this.items=Array.isArray(d.items)?d.items:[];this.lastCheck=d.lastCheck||0;}catch{}}
 persist(){atomic(this.file,{items:this.items,lastCheck:this.lastCheck});}
 view(){return {job:this.job,items:this.items,lastCheck:this.lastCheck,checking:!!this.checking};}
 start(v){check(!this.job||this.job.status!=='running','Ein Download läuft bereits');check(['modrinth','curseforge'].includes(v.provider),'Ungültige Quelle');check(typeof v.project==='string'&&typeof v.version==='string','Version auswählen');check(v.confirm===true,'Download fremder Mods ausdrücklich bestätigen');
  const job=this.job={id:crypto.randomUUID(),status:'running',stage:'Versionsdaten laden',done:0,total:0,bytes:0,started:Date.now(),dir:''};
  fs.writeFileSync(this.lock,String(process.pid));void this.run(v,job).catch(e=>{job.status='error';job.stage=String(e.message).slice(0,200);}).finally(()=>{try{fs.unlinkSync(this.lock);}catch{}});return job;
 }
 async importArchive(stream,{name,size,confirmed}){
  check(!this.job||this.job.status!=='running','Ein Download läuft bereits');
  check(confirmed===true,'Manuellen Import bestätigen');check(typeof name==='string'&&name.length>4&&name.length<=180&&name.toLowerCase().endsWith('.zip')&&!/[\\/\x00-\x1f]/.test(name),'Bitte eine lokale Server-ZIP wählen');
  check(Number.isSafeInteger(size)&&size>=22&&size<=2*1024**3,'ZIP-Datei muss zwischen 22 Bytes und 2 GB liegen');
  let dir=freshDir(this.base),file=path.join(dir,'serverpack.zip'),j={id:crypto.randomUUID(),status:'running',stage:'Manueller ZIP-Import',done:0,total:size,bytes:0,started:Date.now(),dir,unit:'bytes'};
  fs.writeFileSync(this.lock,String(process.pid));this.job=j;
  const h=crypto.createHash('sha256');let received=0;
  try{
   const meter=new Transform({transform(chunk,enc,cb){received+=chunk.length;if(received>size)return cb(Error('Dateigröße überschritten'));h.update(chunk);j.bytes=received;cb(null,chunk);}});
   await pipeline(stream,meter,fs.createWriteStream(file,{flags:'wx'}));check(received===size,'Unvollständiger Upload');
   // Inspect only the ZIP bookends, never decompress or run manually supplied files.
   let fd=fs.openSync(file,'r');try{let start=Buffer.alloc(4),tail=Buffer.alloc(Math.min(size,65557));fs.readSync(fd,start,0,4,0);fs.readSync(fd,tail,0,tail.length,size-tail.length);
    check(start.readUInt32LE(0)===0x04034b50,'Keine ZIP-Datei');let end=-1;
    for(let i=tail.length-22;i>=0;i--)if(tail.readUInt32LE(i)===0x06054b50&&i+22+tail.readUInt16LE(i+20)===tail.length){end=i;break;}
    check(end>=0&&tail.readUInt16LE(end+4)===0&&tail.readUInt16LE(end+6)===0&&tail.readUInt16LE(end+10)>0&&tail.readUInt32LE(end+16)+tail.readUInt32LE(end+12)<=size-tail.length+end,'Ungültiges oder nicht unterstütztes ZIP-Format');
   }finally{fs.closeSync(fd);}
   const info={provider:'manual',project:'',version:j.id,name,number:'Manueller Import',date:new Date().toISOString(),gameVersion:'',loader:'',dir,checksum:h.digest('hex'),ready:'ZIP übernommen. Herkunft nicht automatisch verifiziert; keine Ausführung, kein Entpacken, keine Versionsprüfung.'};
   fs.writeFileSync(path.join(dir,'GSCC-Paketinfo.json'),JSON.stringify(info,null,2));this.items.push(info);try{this.persist();}catch(e){this.items.pop();throw e;}j.status='ready';j.stage=info.ready;return {imported:true,dir,checksum:info.checksum};
  }catch(e){try{fs.rmSync(dir,{recursive:true,force:true});}catch{}j.status='error';j.stage='Manueller Import fehlgeschlagen: '+String(e.message).slice(0,120);throw e;}finally{try{fs.unlinkSync(this.lock);}catch{}}
 }
 async run(v,j){
  let dir,info;const onBytes=n=>{j.bytes+=n;};
  if(v.provider==='curseforge'){
   let f=await curseForgeFile(v.project,v.version);const hash=f.hashes?.find(x=>x.algo===1)?.value;check(hash,'Serverpack ohne SHA1-Prüfsumme: nur manueller Download');check(Number.isSafeInteger(f.fileLength)&&f.fileLength>0,'Dateigröße fehlt');
   dir=freshDir(this.base);j.dir=dir;j.stage='Offizielles CurseForge-Serverarchiv herunterladen';j.total=f.fileLength;j.unit='bytes';
   await download(f.downloadUrl,path.join(dir,'serverpack.zip'),hash,'sha1',f.fileLength,onBytes);
   info={provider:v.provider,project:v.project,version:v.version,name:String(f.displayName||f.fileName).slice(0,100),number:String(f.displayName||f.fileName).slice(0,100),date:f.fileDate,gameVersion:(f.gameVersions||[]).find(x=>/^\d+\.\d+/.test(x))||'',loader:'',dir,ready:'Offizielles Serverarchiv geladen. Vor Ausführung Inhalt prüfen und unter Standardkonto einrichten.'};
  }else{
   let f=await getPackVersion(v.version);check(f.project_id===v.project,'Version gehört nicht zum Projekt');let file=f.files?.find(x=>x.primary&&x.filename?.endsWith('.mrpack'))||f.files?.find(x=>x.filename?.endsWith('.mrpack'));check(file?.hashes?.sha512&&Number.isSafeInteger(file.size)&&file.size>0,'Kein prüfbares Modpack verfügbar');
   dir=freshDir(this.base);j.dir=dir;j.stage='Modpack-Manifest herunterladen';j.total=file.size;
   const archive=path.join(dir,'original.mrpack');await download(file.url,archive,file.hashes.sha512,'sha512',file.size,onBytes,fetch,128*1024**2);
   const entries=archiveEntries(fs.readFileSync(archive)),index=entries.get('modrinth.index.json');check(index,'Modpack-Manifest fehlt');
   let m=JSON.parse(index.read().toString('utf8'));check(m.game==='minecraft'&&m.formatVersion===1&&versionOK(m.dependencies?.minecraft)&&Array.isArray(m.files)&&m.files.length<=4000,'Modpack-Format nicht unterstützt');
   let mc=m.dependencies.minecraft,loaderKeys=['fabric-loader','forge','neoforge','quilt-loader'].filter(k=>m.dependencies[k]);check(loaderKeys.length===1,'Modloader nicht eindeutig');let lk=loaderKeys[0],lv=m.dependencies[lk];check(versionOK(lv),'Ungültige Modloader-Version');
   const loader=lk.replace('-loader',''),serverDir=path.join(dir,'server');fs.mkdirSync(serverDir);
   let files=m.files.filter(x=>x.env?.server!=='unsupported'&&x.env?.server!=='optional'),optional=m.files.filter(x=>x.env?.server==='optional').length;
   let seen=new Set(),sum=0;for(let x of files){let rel=safeRelative(x.path),k=rel.toLowerCase();check(!seen.has(k)&&x.hashes?.sha512&&Array.isArray(x.downloads)&&x.downloads.length&&Number.isSafeInteger(x.fileSize)&&x.fileSize>0,'Ungültige Modpack-Datei');seen.add(k);sum+=x.fileSize;check(sum<=20*1024**3,'Modpack größer als 20 GB');}
   const manifest=await json('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json');let release=manifest.versions.find(x=>x.id===mc);check(release,'Minecraft-Version nicht verfügbar');let metadata=await json(release.url),jar=metadata.downloads?.server;check(jar?.sha1&&jar?.size,'Kein offizielles Server-JAR verfügbar');
   j.total=file.size+sum+jar.size;j.unit='bytes';j.stage='Server-Mods herunterladen';
   for(let x of files){let u=x.downloads.find(u=>{try{urlOK(u);return true;}catch{return false;}});check(u,'Modpack enthält nicht freigegebene Downloadquelle');await download(u,path.join(serverDir,safeRelative(x.path)),x.hashes.sha512,'sha512',x.fileSize,onBytes);j.done++;}
   j.stage='Serverkonfiguration vorbereiten';
   for(let prefix of ['overrides/','server-overrides/'])for(let a of entries.values())if(a.name.startsWith(prefix)){let rel=safeRelative(a.name.slice(prefix.length));let target=path.join(serverDir,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,a.read());}
   j.stage='Minecraft-Server herunterladen';await download(jar.url,path.join(dir,'minecraft-server.jar'),jar.sha1,'sha1',jar.size,onBytes);
   if(loader==='fabric'){
    let installers=await json('https://meta.fabricmc.net/v2/versions/installer');let installer=installers.find(x=>x.stable);check(installer&&versionOK(installer.version),'Fabric Installer nicht verfügbar');
    j.stage='Fabric-Launcher herunterladen';await download('https://meta.fabricmc.net/v2/versions/loader/'+mc+'/'+lv+'/'+installer.version+'/server/jar',path.join(dir,'fabric-server-launch.jar'),null,'sha256',0,onBytes,fetch,16*1024**2);
   }
   const loaderSource={fabric:'https://fabricmc.net/use/server/',forge:'https://files.minecraftforge.net/',neoforge:'https://neoforged.net/',quilt:'https://quiltmc.org/en/install/server/'}[loader];
   info={provider:v.provider,project:v.project,version:v.version,name:String(m.name||f.name).slice(0,100),number:String(f.version_number).slice(0,100),date:f.date_published,gameVersion:mc,loader,loaderVersion:lv,java:metadata.javaVersion?.majorVersion||null,dir,files:files.length,optional,loaderSource,ready:'Dateien vorbereitet. Loader/Java und EULA prüfen. Kein Start unter Administratorrechten.'};
  }
  fs.writeFileSync(path.join(dir,'GSCC-Paketinfo.json'),JSON.stringify(info,null,2));this.items.push(info);this.persist();j.status='ready';j.stage=info.ready;
 }
 async checkUpdates(force=false){if(this.checking||(!force&&Date.now()-this.lastCheck<86400000))return;this.checking=true;try{
  for(const item of this.items){if(item.provider==='manual')continue;try{
    if(item.provider==='curseforge'&&!curseForgeAvailable()){item.checkError='CurseForge API-Key fehlt';continue;}
    const v=item.provider==='modrinth'?await packVersions(item.project):await curseForgeServerFiles(item.project);
    item.update=newerRelease(item,v);item.checkError='';
   }catch(e){item.checkError=String(e.message).slice(0,160);}}
  this.lastCheck=Date.now();this.persist();
 }finally{this.checking=false;}}
}
