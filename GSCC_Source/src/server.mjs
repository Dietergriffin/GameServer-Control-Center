import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {Manager,tail} from './manager.mjs';import {read,passwordHash,check,redact} from './core.mjs';import {detailForLog,summarizeEvent} from './events.mjs';
import {searchMods,packVersions} from './modrinth.mjs';
import {searchCurseForge,featuredSearch,curseForgeAvailable,curseForgeServerFiles,configureCurseForge,testCurseForge} from './curseforge.mjs';
import {sources} from './mod-sources.mjs';
import {MinecraftPrep} from './minecraft-prepare.mjs';
import {ProviderCredentials} from './provider-credentials.mjs';
import {fingerprint} from './game-api.mjs';
const root=path.resolve(import.meta.dirname,'..');const cfg=read(path.join(root,'data','config.json'));const m=new Manager(root,cfg);const providers=new ProviderCredentials(root);configureCurseForge(()=>providers.key());const prep=new MinecraftPrep(root,cfg);let sessions=new Map(),attempts=new Map(),creating=false;
const assets={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};
function json(res,status,v){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v));}
async function body(req){check((req.headers['content-type']||'').startsWith('application/json'),'JSON erforderlich');let out='';for await(let d of req){out+=d;check(out.length<128*1024,'Anfrage zu groß');}return out?JSON.parse(out):{};}
function nonce(){return crypto.randomBytes(32).toString('base64url');}
function auth(req){let cookie=(req.headers.cookie||'').match(/(?:^|;\s*)gscc=([\w-]+)/)?.[1];let session=sessions.get(cookie);if(!session||session.exp<Date.now())return null;session.exp=Date.now()+8*3600000;return {cookie,...session};}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://shared.fastly.steamstatic.com https://shared.akamai.steamstatic.com https://cdn.cloudflare.steamstatic.com https://cdn.akamai.steamstatic.com https://cdn.modrinth.com https://media.forgecdn.net https://mediafilez.forgecdn.net https://mediafiles.forgecdn.net https://www.minecraft.net https://hytale.com https://pathoftitans.com https://kingdomsconnected.com https://media.vintagestory.at; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 try{
  const hosts=['127.0.0.1:'+cfg.port,'localhost:'+cfg.port];check(hosts.includes(req.headers.host),'Nur lokaler Zugriff erlaubt');
  let url=new URL(req.url,'http://127.0.0.1:'+cfg.port);let p=url.pathname;
  if(req.method==='GET'&&assets[p]){let f=assets[p];res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript; charset=utf-8':'text/css; charset=utf-8'});return res.end(fs.readFileSync(path.join(root,'public',f)));}
  if(req.method!=='GET'){check(req.method==='POST','Methode nicht erlaubt');check(req.headers.origin==='http://'+req.headers.host,'Origin nicht erlaubt');}
  if(p==='/api/health'&&req.method==='GET')return json(res,200,{service:'gscc',version:'0.3.2'});
  if(p==='/api/login'&&req.method==='POST'){
   let ip=req.socket.remoteAddress,prev=attempts.get(ip)||{count:0,time:Date.now()};if(Date.now()-prev.time>600000)prev={count:0,time:Date.now()};check(prev.count<10,'Zu viele Anmeldeversuche; 10 Minuten warten');
   let v=await body(req);let actual=passwordHash(String(v.password||'').slice(0,512),cfg.auth.salt).hash;
   if(v.user!=='admin'||!crypto.timingSafeEqual(Buffer.from(actual,'hex'),Buffer.from(cfg.auth.hash,'hex'))){prev.count++;attempts.set(ip,prev);return json(res,401,{error:'Ungültige Anmeldung'});}
   attempts.delete(ip);let token=nonce(),csrf=nonce();sessions.set(token,{csrf,exp:Date.now()+8*3600000});res.setHeader('Set-Cookie','gscc='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800');return json(res,200,{csrf});
  }
  let a=auth(req);if(!a)return json(res,401,{error:'Anmeldung erforderlich'});
  if(req.method==='POST')check(req.headers['x-csrf-token']===a.csrf,'CSRF Prüfung fehlgeschlagen');
  if(p==='/api/me')return json(res,200,{csrf:a.csrf});
  if(p==='/api/logout'&&req.method==='POST'){sessions.delete(a.cookie);res.setHeader('Set-Cookie','gscc=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return json(res,200,{});}
  if(p==='/api/state'&&req.method==='GET')return json(res,200,{...m.view(),packUpdates:prep.view(),providers:{curseforge:providers.status()}});
  if(p==='/api/host/log'&&req.method==='GET')return json(res,200,{text:detailForLog(redact(tail(path.join(root,'data','logs','host.events.log'))))});
  if(p==='/api/providers/curseforge'&&req.method==='GET')return json(res,200,providers.status());
  if(p==='/api/providers/curseforge'&&req.method==='POST'){
   const v=await body(req);
   if(v.action==='save')return json(res,200,await providers.save(v.key,testCurseForge));
   if(v.action==='test'){check(providers.key(),'Kein API-Key hinterlegt');await testCurseForge(providers.key());return json(res,200,{...providers.status(),connected:true});}
   if(v.action==='remove')return json(res,200,providers.remove());
   throw Error('Unbekannte Aktion');
  }
  if(p==='/api/mod-sources'&&req.method==='GET')return json(res,200,{sources,curseforge:curseForgeAvailable()});
  if(p==='/api/modrinth/search'&&req.method==='GET'){let input={query:url.searchParams.get('query')||'',loader:url.searchParams.get('loader')||'',version:url.searchParams.get('version')||'',type:url.searchParams.get('type')||'mod',offset:Number(url.searchParams.get('offset')||0),limit:Number(url.searchParams.get('limit')||20),sort:url.searchParams.get('sort')||'relevance'};let provider=url.searchParams.get('provider')||'modrinth';check(['modrinth','curseforge','curated'].includes(provider),'Ungültige Quelle');const known=input.query.trim()&&provider!=='curated'&&input.offset===0?featuredSearch(input).items:[];if(provider==='curseforge'&&!curseForgeAvailable())return json(res,200,{items:[],total:0,offset:0,limit:input.limit,requiresKey:true,relatedLinks:known});const found=provider==='curated'?featuredSearch(input):provider==='curseforge'?await searchCurseForge(input):await searchMods(input);return json(res,200,{...found,relatedLinks:known.filter(x=>!found.items.some(y=>String(y.id)===String(x.projectId)))});}
  if(p==='/api/pack-versions'&&req.method==='GET'){let id=url.searchParams.get('id');return json(res,200,url.searchParams.get('provider')==='curseforge'?await curseForgeServerFiles(id):await packVersions(id));}
  if(p==='/api/pack-jobs'&&req.method==='GET')return json(res,200,prep.view());
  if(p==='/api/pack-import'&&req.method==='POST'){
   check(req.headers['content-type']==='application/zip','Nur ZIP-Dateien importieren');
   return json(res,201,await prep.importArchive(req,{name:decodeURIComponent(req.headers['x-package-name']||''),size:Number(req.headers['content-length']),confirmed:req.headers['x-confirm-import']==='yes'}));
  }
  if(p==='/api/pack-prepare'&&req.method==='POST')return json(res,202,prep.start(await body(req)));
  if(p==='/api/pack-check'&&req.method==='POST'){await body(req);void prep.checkUpdates(true).catch(()=>{});return json(res,202,{started:true});}
  if(p==='/api/catalog/import'&&req.method==='POST')return json(res,200,m.importCatalog(await body(req)));
  if(p==='/api/catalog'&&req.method==='POST')return json(res,201,m.addCustom(await body(req)));
  if(p==='/api/search'&&req.method==='POST'){await body(req);void m.discover().catch(e=>console.error('Discovery:',e.message));return json(res,202,{started:true});}
  if(p==='/api/instances'&&req.method==='POST'){check(!creating,'Instanz wird bereits erstellt');creating=true;try{return json(res,201,await m.create(await body(req)));}finally{creating=false;}}
  let match=p.match(/^\/api\/instances\/([a-f0-9-]{36})\/([a-z-]+)$/);check(match,'Unbekannte Route');let s=m.get(match[1]),op=match[2];
  if(req.method==='GET'){
   if(op==='logs'){let secret=m.secrets(s);let kind=url.searchParams.get('type')||'game';check(['game','steam','events'].includes(kind),'Ungültiges Log');let output=tail(m.logPath(s,kind));if(kind==='events')output=detailForLog(output);if(kind==='game'&&s.game==='valheim')output+='\n'+tail(path.join(s.dir,'gscc-valheim.log'));return json(res,200,{text:redact(output,[secret.token,secret.admin,...Object.values(secret.settings||{})])});}
   if(op==='diagnostics')return json(res,200,m.diagnostic(s));
   if(op==='backups')return json(res,200,m.backups(s));
   if(op==='fingerprint'){await m.connectedPort(s,'game');check(s.game==='satisfactory','Nur Satisfactory');return json(res,200,{pin:await fingerprint(s.ports.game)});}
   if(op==='live')return json(res,200,await m.live(s));
   if(op==='players')return json(res,200,{players:await m.players(s)});
   if(op==='report')return json(res,200,{version:'0.3.2',game:s.game,branch:s.branch,status:m.public(s).status,diagnostics:m.diagnostic(s).map(c=>({...c,name:c.name.replace(/\b\d{4,5}\b/g,'[PORT]')})),platform:process.platform,node:process.version}); 
  }
  if(req.method==='POST'){
   let v=await body(req);
   if(op==='settings')return json(res,200,await m.edit(s,v));
   if(op==='connect')return json(res,200,await m.connectSat(s,v));
   if(op==='live')return json(res,200,await m.live(s,v));
   if(op==='action'){check(!m.busy.has(s.id),'Instanz beschäftigt');void m.action(s,v.action,v).catch(()=>{});return json(res,202,{started:true});}
  }
  return json(res,404,{error:'Unbekannte Route'});
 }catch(e){if(!res.headersSent)json(res,400,{error:/Command failed:|powershell\.exe|CategoryInfo|FullyQualifiedErrorId/i.test(e.message)?summarizeEvent('FEHLER Anfrage: '+e.message).message:String(e.message||'Anfrage fehlgeschlagen').slice(0,200)});else res.end();}
});
server.on('error',e=>{console.error(e.message);process.exit(1);});
server.listen(cfg.port,'127.0.0.1',()=>console.log('GSCC läuft: http://127.0.0.1:'+cfg.port));
void m.tick();setInterval(()=>void m.tick(),15000);setInterval(()=>{for(let [k,v] of sessions)if(v.exp<Date.now())sessions.delete(k);},60000);

void prep.checkUpdates().catch(()=>{});setInterval(()=>void prep.checkUpdates().catch(()=>{}),60*60*1000);
