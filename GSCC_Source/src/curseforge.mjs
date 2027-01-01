import {check} from './core.mjs';
import {featuredPacks} from './mod-sources.mjs';
const base='https://api.curseforge.com/v1';
const loaders={forge:1,fabric:4,quilt:5,neoforge:6};
let keySource=()=>process.env.GSCC_CURSEFORGE_API_KEY||'';
export function configureCurseForge(getter){keySource=getter;}
function key(){return keySource();}
export function curseForgeAvailable(){return !!key();}
async function cf(p,fetcher=fetch,apiKey=key()){
 check(apiKey,'CurseForge ist nicht verbunden. Genehmigten API-Key unter Modquellen verbinden oder offizielle Downloadseite verwenden.');
 let r=await fetcher(base+p,{headers:{'Accept':'application/json','x-api-key':apiKey},redirect:'error',signal:AbortSignal.timeout(20000)});
 check(r.ok,'CurseForge-Anfrage fehlgeschlagen (HTTP '+r.status+')');return r.json();
}
function safeSite(v){try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='www.curseforge.com'?u.href:'';}catch{return '';}}
function safeIcon(v){try{const u=new URL(v);return u.protocol==='https:'&&['media.forgecdn.net','mediafilez.forgecdn.net','mediafiles.forgecdn.net'].includes(u.hostname)?u.href:'';}catch{return '';}}
export async function searchCurseForge({query='',loader='',version='',type='mod',offset=0,limit=20},fetcher=fetch,apiKey=key()){
 check(typeof query==='string'&&query.length<=100&&['mod','modpack'].includes(type),'Ungültige Suche');
 check(!loader||loaders[loader],'Ungültiger Loader');check(!version||/^[0-9][0-9A-Za-z._-]{0,24}$/.test(version),'Ungültige Version');
 check([20,40,60].includes(limit)&&Number.isInteger(offset)&&offset>=0&&offset+limit<=10000,'CurseForge-Seitenlimit erreicht');
 let q=new URLSearchParams({gameId:'432',classId:type==='modpack'?'4471':'6',searchFilter:query,index:String(offset),pageSize:String(limit),sortField:'2',sortOrder:'desc'});
 if(version)q.set('gameVersion',version);if(loader)q.set('modLoaderType',String(loaders[loader]));
 let r=await cf('/mods/search?'+q,fetcher,apiKey);
 check(Array.isArray(r.data),'Ungültige CurseForge-Antwort');
 return {items:r.data.slice(0,limit).filter(x=>Number.isSafeInteger(x.id)).map(x=>({provider:'curseforge',id:String(x.id),title:String(x.name||'').slice(0,100),description:String(x.summary||'').slice(0,240),downloads:Number(x.downloadCount)||0,serverSide:'unknown',icon:safeIcon(x.logo?.thumbnailUrl),url:safeSite(x.links?.websiteUrl)})),offset,limit,total:Math.min(10000,Number(r.pagination?.totalCount)||0)};
}
export function featuredSearch({query='',loader='',version='',type='modpack'}={}){let items=featuredPacks.filter(x=>type==='modpack'&&(!loader||loader===x.loader)&&(!version||version===x.version)&&(!query||x.title.toLowerCase().includes(query.toLowerCase().replace('creative life','create live').replace('creative live','create live'))));return {items,total:items.length,offset:0,limit:20};}
export async function curseForgeServerFiles(projectId,apiKey=key(),fetcher=fetch){
 check(/^\d{1,10}$/.test(String(projectId)),'Ungültiges CurseForge-Projekt');
 const r=await cf('/mods/'+projectId+'/files?pageSize=50&index=0',fetcher,apiKey);
 check(Array.isArray(r.data),'Ungültige Dateiliste');
 return r.data.filter(x=>x.isServerPack===true||x.serverPackFileId).map(x=>({id:String(x.isServerPack?x.id:x.serverPackFileId),name:String(x.displayName||x.fileName).slice(0,100),number:String(x.displayName||x.fileName).slice(0,100),date:x.fileDate,channel:x.releaseType===1?'release':'beta',gameVersions:(x.gameVersions||[]).filter(v=>/^\d+\.\d+/.test(v)),loaders:(x.gameVersions||[]).map(v=>String(v).toLowerCase()).filter(v=>v in loaders)})).filter((x,i,a)=>a.findIndex(v=>v.id===x.id)===i);
}
export async function curseForgeFile(projectId,fileId,apiKey=key(),fetcher=fetch){
 check(/^\d{1,10}$/.test(String(projectId))&&/^\d{1,10}$/.test(String(fileId)),'Ungültige CurseForge-Datei');
 const r=await cf('/mods/'+projectId+'/files/'+fileId,fetcher,apiKey);check(r.data?.isServerPack===true,'Nur ausdrücklich veröffentlichte Serverpacks erlaubt');
 check(r.data.downloadUrl,'Der Autor erlaubt keinen API-Download. Benutze die offizielle Downloadseite.');
 return r.data;
}

export async function testCurseForge(apiKey=key(),fetcher=fetch){
 // Test access to Minecraft using only the official API. No key is returned.
 try{const r=await cf('/games/432',fetcher,apiKey);check(r.data?.id===432,'Minecraft-Zugriff nicht bestätigt');return {connected:true};}
 catch(e){if(/HTTP (401|403)/.test(e.message))throw Error('CurseForge lehnt den API-Key ab oder der Zugriff ist nicht freigegeben.');if(/HTTP 429/.test(e.message))throw Error('CurseForge-Limit erreicht. Später erneut versuchen.');throw Error('CurseForge-Verbindung konnte nicht bestätigt werden. Netzwerk und API-Freigabe prüfen.');}
}
