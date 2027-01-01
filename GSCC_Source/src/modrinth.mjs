import {check} from './core.mjs';
const endpoint='https://api.modrinth.com/v2';
export const modLoaders=['fabric','forge','neoforge','quilt'];
const types=new Set(['mod','modpack']);
const clean=(value,max=200)=>String(value??'').slice(0,max);
export function modrinthQuery({query='',loader='',version='',type='mod',offset=0,limit=20,sort='relevance'}={}){
 check(typeof query==='string'&&query.length<=100,'Suchtext maximal 100 Zeichen');
 check(loader===''||modLoaders.includes(loader),'Modloader auswählen');
 check(typeof version==='string'&&(!version||/^[0-9][0-9A-Za-z._-]{0,24}$/.test(version)),'Ungültige Minecraft-Version');
 check(types.has(type),'Ungültiger Projekttyp');
 check(Number.isInteger(offset)&&offset>=0&&offset<=100000,'Ungültige Ergebnisseite');
 check([20,40,60,100].includes(limit),'Ungültige Seitengröße');
 check(['relevance','downloads','updated','newest','follows'].includes(sort),'Ungültige Sortierung');
 const url=new URL(endpoint+'/search');
 url.searchParams.set('query',query.trim());url.searchParams.set('limit',String(limit));url.searchParams.set('offset',String(offset));url.searchParams.set('index',sort);
 url.searchParams.set('facets',JSON.stringify([['project_type:'+type],...(loader?[['categories:'+loader]]:[]),...(version?[['versions:'+version]]:[]),['server_side:required','server_side:optional']]));
 return url;
}
function icon(value){try{let u=new URL(value);return u.protocol==='https:'&&u.hostname==='cdn.modrinth.com'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
export async function modrinthJSON(url,fetcher=fetch){
 let result;try{result=await fetcher(url,{headers:{'User-Agent':'GSCC/0.3.2 (local gameserver management)','Accept':'application/json'},redirect:'error',signal:AbortSignal.timeout(20000)});}catch{throw Error('Modrinth nicht erreichbar. Internetverbindung prüfen.');}
 check(result.ok,'Modrinth-Anfrage momentan nicht verfügbar (HTTP '+Number(result.status)+')');return result.json();
}
export async function searchMods(input,fetcher=fetch){
 const url=modrinthQuery(input),data=await modrinthJSON(url,fetcher);check(Array.isArray(data.hits),'Ungültige Modrinth-Antwort');
 const limit=Number(url.searchParams.get('limit')),offset=Number(url.searchParams.get('offset'));
 const hits=data.hits.slice(0,limit).filter(x=>x&&typeof x.project_id==='string'&&/^[A-Za-z0-9]{1,32}$/.test(x.project_id)&&['required','optional'].includes(x.server_side)).map(x=>({provider:'modrinth',id:x.project_id,title:clean(x.title,100),description:clean(x.description,240),slug:clean(x.slug,100),downloads:Number.isFinite(x.downloads)?Math.max(0,Math.floor(x.downloads)):0,serverSide:x.server_side,clientSide:clean(x.client_side,20),icon:icon(x.icon_url),url:'https://modrinth.com/project/'+x.project_id}));
 return {items:hits,offset,limit,total:Number.isFinite(data.total_hits)?Math.max(0,data.total_hits):hits.length,version:input.version,loader:input.loader,type:input.type};
}
const idOK=id=>typeof id==='string'&&/^[A-Za-z0-9]{1,32}$/.test(id);
export async function packVersions(id,fetcher=fetch){
 check(idOK(id),'Ungültiges Projekt');const data=await modrinthJSON(endpoint+'/project/'+id+'/version',fetcher);check(Array.isArray(data),'Ungültige Versionsliste');
 return data.filter(v=>idOK(v.id)&&v.files?.some(f=>typeof f.filename==='string'&&f.filename.endsWith('.mrpack'))).slice(0,150).map(v=>({id:v.id,name:clean(v.name,100),number:clean(v.version_number,80),gameVersions:Array.isArray(v.game_versions)?v.game_versions.slice(0,20):[],loaders:Array.isArray(v.loaders)?v.loaders.filter(x=>modLoaders.includes(x)):[],date:clean(v.date_published,50),channel:clean(v.version_type,20)}));
}
export async function getPackVersion(id,fetcher=fetch){check(idOK(id),'Ungültige Version');return modrinthJSON(endpoint+'/version/'+id,fetcher);}
