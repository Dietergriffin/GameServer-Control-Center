import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {catalog,portsFor,defaults} from './catalog.mjs';
export const id=()=>crypto.randomUUID();
export function atomic(file,val){fs.mkdirSync(path.dirname(file),{recursive:true});let tmp=file+'.'+id()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(val,null,2),{mode:0o600});fs.renameSync(tmp,file);}
export function read(file){return JSON.parse(fs.readFileSync(file,'utf8'));}
export function check(cond,msg){if(!cond)throw Error(msg);}
export function string(v,max=100){check(typeof v==='string' && v.length<=max && !/[\x00-\x1f\x7f]/.test(v),'Ungültiger Text');return v;}
export function makeSettings(game,input={},old=defaults(game)){
 const out={...old};
 for(const f of catalog[game].fields){if(!(f.key in input))continue;let v=input[f.key];
 if(f.type==='boolean')check(typeof v==='boolean','Ungültiger Schalter');
 else if(f.type==='number')check(typeof v==='number'&&Number.isFinite(v)&&(f.key!=='maxPlayers'||Number.isInteger(v))&&v>=f.min&&v<=f.max,'Zahl außerhalb des Bereichs: '+f.label);
 else {v=string(v,200);if(f.type==='secret'&&v==='')continue; if(game==='palworld')check(!/["\\]/.test(v),'Palworld: Anführungszeichen und Backslash nicht erlaubt');}
 out[f.key]=v;
 } return out;
}
export function reserve(game,requested,occupied){
 const list=catalog[game].ports, taken=new Set(occupied.map(p=>p.protocol+':'+p.port)),result={};
 for(const p of list){
  let n=p.offset?result.game+p.offset:Number(requested?.[p.key]??p.port);
  check(Number.isInteger(n)&&n>=1024&&n<=65535,'Port muss 1024–65535 sein');
  const free=x=>p.protocols.every(proto=>!taken.has(proto+':'+x));
  if(p.offset||requested?.[p.key]!=null)check(free(n),'Portkonflikt: '+n);
  else {while(n<=65535&&(!free(n)||(game==='valheim'&&p.key==='game'&&taken.has('UDP:'+(n+1)))))n++;check(n<=65535,'Kein freier Port');}
  result[p.key]=n;for(const proto of p.protocols)taken.add(proto+':'+n);
 }return result;
}
export function schedule(input={}){
 const times=Array.isArray(input.times)?[...new Set(input.times)]:[];
 check(times.length<=24&&times.every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),'Uhrzeiten im Format HH:MM');
 const days=Array.isArray(input.days)?[...new Set(input.days)]:[0,1,2,3,4,5,6];
 check(days.every(d=>Number.isInteger(d)&&d>=0&&d<=6),'Ungültige Wochentage');
 return {times,days,update:input.update===true,backup:input.backup===true,onlyEmpty:input.onlyEmpty!==false};
}
export function due(s,now=new Date()){
 const t=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const key=[now.getFullYear(),now.getMonth()+1,now.getDate(),t].join('-');
 return s.schedule.days.includes(now.getDay())&&s.schedule.times.includes(t)&&s.lastSlot!==key?key:null;
}
export function secretBox(key){return {
 seal(v){let iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);let b=Buffer.concat([c.update(JSON.stringify(v)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),b]).toString('base64');},
 open(v){if(!v)return {};let b=Buffer.from(v,'base64'),d=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]));}
};}
export function passwordHash(p,salt=crypto.randomBytes(16).toString('hex')){return {salt,hash:crypto.scryptSync(p,salt,64).toString('hex')};}
export function safeName(s){return string(s,60).replace(/[^a-zA-Z0-9_-]/g,'-')||'server';}
export function redact(line,secrets=[]){let out=String(line);for(const s of secrets)if(s&&s.length>=4)out=out.split(s).join('[REDACTED]');return out.replace(/((?:password|token|apikey|authorization)\s*[:=]\s*)[^\s,;]+/gi,'$1[REDACTED]');}
