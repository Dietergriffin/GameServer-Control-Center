import fs from 'node:fs';import path from 'node:path';import {execFile,spawn} from 'node:child_process';import {promisify} from 'node:util';import {catalog,portsFor} from './catalog.mjs';import {check} from './core.mjs';
const exec=promisify(execFile),script=path.resolve(import.meta.dirname,'../scripts/host.ps1');
export const windows=process.platform==='win32';
export async function scan(){check(windows,'Windows-Host erforderlich');let {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-File',script,'scan'],{timeout:45000,maxBuffer:16*1024*1024,windowsHide:true});return JSON.parse(stdout.replace(/^\uFEFF/,''));}
export const norm=p=>path.resolve(p).toLowerCase();
export function matches(s,snapshot){return snapshot.processes.filter(p=>(catalog[s.game].downloadOnly||catalog[s.game].processes.some(n=>n.toLowerCase()===path.basename(p.exe).toLowerCase()))&&norm(p.exe).startsWith(norm(s.dir)+path.sep));}
export function ruleName(s,p){return 'GSCC-'+s.id+'-'+p.protocol+'-'+p.port;}
export async function firewall(s){
 for(let p of portsFor(s.game,s.ports)){
 let spec=Buffer.from(JSON.stringify({...p,name:ruleName(s,p)})).toString('base64');
 await exec('powershell.exe',['-NoProfile','-NonInteractive','-File',script,'firewall',spec],{timeout:30000,windowsHide:true});
 }
}
export function background(exe,args,cwd,log,env={}){
 fs.mkdirSync(path.dirname(log),{recursive:true});let fd=fs.openSync(log,'a');
 try {let child=spawn(exe,args,{cwd,env:{...process.env,...env},detached:true,windowsHide:true,stdio:['ignore',fd,fd]});child.unref();return child;}finally{fs.closeSync(fd);}
}
export async function install(exe,args,log){
 fs.mkdirSync(path.dirname(log),{recursive:true});let fd=fs.openSync(log,'a');
 try {return await new Promise((resolve,reject)=>{let p=spawn(exe,args,{cwd:path.dirname(exe),windowsHide:true,stdio:['ignore',fd,fd]});p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(Error('SteamCMD Exitcode '+code)));});}finally{fs.closeSync(fd);}
}
export async function discover(snapshot,roots,known,onProgress=()=>{}){
 let found=new Map(),seen=new Set(),limit=25000,checked=0;
 function add(dir,game){try{if(!catalog[game].exe)return;if(!fs.statSync(path.join(dir,catalog[game].exe)).isFile())return;let key=game+":"+norm(dir);let procs=matches({dir,game},snapshot);let cmd=procs.map(p=>p.command||'').join(' ');let port=cmd.match(/(?:^|\s)-port(?:=|\s+)(\d+)/i),reliable=cmd.match(/(?:^|\s)-ReliablePort=(\d+)/i);let detectedPorts={};if(port)detectedPorts.game=Number(port[1]);if(reliable)detectedPorts.reliable=Number(reliable[1]);found.set(key,{dir,game,running:procs.length>0,detectedPorts,manifest:fs.existsSync(path.join(dir,'steamapps','appmanifest_'+catalog[game].app+'.acf'))});}catch{}}
 for(let d of known)for(const game of Object.keys(catalog))add(d,game);
 for(const p of snapshot.processes){
  for(const [game,c] of Object.entries(catalog))if(c.processes.some(x=>x.toLowerCase()===path.basename(p.exe).toLowerCase())){
   let d=path.dirname(p.exe);for(let i=0;i<5;i++){add(d,game);d=path.dirname(d);}
  }
 }
 let queue=roots.map(r=>[r,0]);
 while(queue.length&&checked<limit){
  const [dir,depth]=queue.shift();let k=norm(dir);if(seen.has(k))continue;seen.add(k);checked++;
  let entries;try {entries=await fs.promises.readdir(dir,{withFileTypes:true});}catch{continue;}
  for(const [game,c] of Object.entries(catalog))if(c.exe&&entries.some(e=>e.isFile()&&e.name.toLowerCase()===c.exe.toLowerCase()))add(dir,game);
  if(path.basename(dir).toLowerCase()==='steamapps')for(const entry of entries){
   let match=entry.name.match(/^appmanifest_(\d+)\.acf$/i);if(!match||!entry.isFile())continue;
   let game=Object.keys(catalog).find(k=>catalog[k].app===Number(match[1]));if(!game||!catalog[game].downloadOnly)continue;
   try{let text=fs.readFileSync(path.join(dir,entry.name),'utf8'),install=text.match(/"installdir"\s+"([^"\\/:]+)"/i)?.[1];if(!install||install==='.'||install==='..')continue;
    let candidate=path.join(dir,'common',install);if(!fs.existsSync(candidate)||!fs.statSync(candidate).isDirectory())continue;
    found.set(game+':'+norm(candidate),{dir:candidate,game,running:matches({game,dir:candidate},snapshot).length>0,detectedPorts:{},manifest:true});
   }catch{}
  }
  // Steam libraries often contain appmanifest files and steamapps/common directories.
  if(depth<7)for(const e of entries)if(e.isDirectory()&&!e.isSymbolicLink()&&!/^(Windows|\$Recycle\.Bin|System Volume Information|WinSxS|node_modules|\.git|AppData|ProgramData|GSCC)$/i.test(e.name))queue.push([path.join(dir,e.name),depth+1]);
  if(checked%200===0)onProgress(checked);
 }
 return {checked,truncated:queue.length>0,found:[...found.values()]};
}
