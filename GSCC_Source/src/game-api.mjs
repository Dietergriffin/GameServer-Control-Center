import tls from 'node:tls';import https from 'node:https';import crypto from 'node:crypto';import fs from 'node:fs';import path from 'node:path';import {check} from './core.mjs';
function connect(port,pin){return new Promise((resolve,reject)=>{
 let s=tls.connect({host:'127.0.0.1',port,rejectUnauthorized:false},()=>{let cert=s.getPeerCertificate();let fingerprint=cert.fingerprint256;if(!fingerprint||(pin&&pin!==fingerprint)){s.destroy();return reject(Error('TLS-Zertifikat geändert oder nicht vertrauenswürdig'));}resolve({s,fingerprint});});
 s.setTimeout(8000,()=>s.destroy(Error('API Timeout')));s.on('error',reject);
});}
export async function fingerprint(port){let {s,fingerprint}=await connect(port);s.destroy();return fingerprint;}
export async function sat(s,secret,fn,data={}){
 check(secret.token&&secret.pin,'Satisfactory API-Token und Zertifikat verbinden');
 let {s:socket}=await connect(s.ports.game,secret.pin);
 return await new Promise((resolve,reject)=>{
 let body=JSON.stringify({function:fn,data});
 const agent=new https.Agent({keepAlive:false});agent.createConnection=(_opts,cb)=>{cb(null,socket);return undefined;};
 const req=https.request({hostname:'127.0.0.1',port:s.ports.game,path:'/api/v1',method:'POST',agent,headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),Authorization:'Bearer '+secret.token}},res=>{
  let out='';res.on('data',d=>{out+=d;if(out.length>1024*1024)req.destroy(Error('API Antwort zu groß'));});res.on('end',()=>{agent.destroy();try{check(res.statusCode>=200&&res.statusCode<300,'Satisfactory API HTTP '+res.statusCode);let v=out?JSON.parse(out):{};check(!v.errorCode,'Satisfactory API: '+v.errorCode);resolve(v.data??v);}catch(e){reject(e);}});
 });req.on('error',e=>{agent.destroy();reject(e);});req.setTimeout(10000,()=>req.destroy(Error('API Timeout')));req.end(body);
 });
}
export async function pal(s,secret,endpoint,body){
 check(secret.admin,'Palworld Admin-Zugang fehlt');
 const auth=Buffer.from('admin:'+secret.admin).toString('base64');
 let res=await fetch('http://127.0.0.1:'+s.ports.api+'/v1/api/'+endpoint,{method:body===undefined?'GET':'POST',headers:{Authorization:'Basic '+auth,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000),redirect:'error'});
 check(res.ok,'Palworld API HTTP '+res.status);let t=await res.text();try{return JSON.parse(t);}catch{return {};}
}
export function configurePal(s,settings,secret){
 let file=path.join(s.dir,'Pal','Saved','Config','WindowsServer','PalWorldSettings.ini'),base=path.join(s.dir,'DefaultPalWorldSettings.ini');
 let text=fs.existsSync(file)?fs.readFileSync(file,'utf8'):fs.existsSync(base)?fs.readFileSync(base,'utf8'):'[/Script/Pal.PalGameWorldSettings]\nOptionSettings=()\n';
 let opts={ServerName:s.name,ServerDescription:settings.description,ServerPassword:settings.password,AdminPassword:secret.admin,ServerPlayerMaxNum:settings.maxPlayers,ExpRate:settings.exp,PalCaptureRate:settings.capture,DayTimeSpeedRate:settings.day,NightTimeSpeedRate:settings.night,bIsPvP:settings.pvp,PublicPort:s.ports.game,RESTAPIEnabled:true,RESTAPIPort:s.ports.api,RCONEnabled:false};
 let m=text.match(/^OptionSettings=\((.*)\)\s*$/m);check(m,'Palworld OptionSettings nicht gefunden. Keine Änderung.');
 // Split only top-level commas; preserve unknown and nested values.
 let parts=[],buf='',depth=0,quote=false,escape=false;
 for(const ch of m[1]){if(escape){buf+=ch;escape=false;continue;}if(ch==='\\'&&quote){buf+=ch;escape=true;continue;}if(ch==='"')quote=!quote;if(!quote){if(ch==='(')depth++;if(ch===')')depth--;if(ch===','&&depth===0){parts.push(buf);buf='';continue;}}buf+=ch;}if(buf)parts.push(buf);check(!quote&&depth===0,'Palworld INI konnte nicht sicher gelesen werden');
 const pairs=new Map(parts.filter(x=>x.includes('=')).map(x=>[x.split('=')[0].trim(),x.slice(x.indexOf('=')+1)]));
 for(const [k,v] of Object.entries(opts)){if(typeof v==='string')check(!/["\\\r\n]/.test(v),'Palworld: Anführungszeichen/Backslash nicht erlaubt');pairs.set(k,typeof v==='string'?'"'+v+'"':typeof v==='boolean'?(v?'True':'False'):String(v));}
 fs.mkdirSync(path.dirname(file),{recursive:true});if(fs.existsSync(file))fs.copyFileSync(file,file+'.gscc-previous');let tmp=file+'.gscc-tmp';fs.writeFileSync(tmp,text.replace(m[0],'OptionSettings=('+[...pairs].map(([k,v])=>k+'='+v).join(',')+')\n'));fs.renameSync(tmp,file);
}
export function palSecret(){return crypto.randomBytes(24).toString('base64url');}
