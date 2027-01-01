import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {atomic,passwordHash,read,check} from './core.mjs';

export function configure(root,args=[]){
 const data=path.join(root,'data'),file=path.join(data,'config.json'),key=path.join(data,'key'),instances=path.join(data,'instances.json');
 fs.mkdirSync(data,{recursive:true});
 const exists=fs.existsSync(file);
 let config=exists?read(file):null;
 if(exists){
   check(config&&typeof config.steam==='string'&&typeof config.games==='string'&&typeof config.importSat==='string'&&Number.isInteger(config.port)&&config.port>=1024&&config.port<=65535&&/^[a-f0-9]{32}$/i.test(config.auth?.salt||'')&&/^[a-f0-9]{128}$/i.test(config.auth?.hash||''),'Bestehende config.json ist ungueltig. Keine Aenderungen vorgenommen.');
 }else{
   check(!fs.existsSync(instances),'Konfiguration fehlt, aber Instanzdaten vorhanden. Keine Aenderungen vorgenommen.');
   check(args[0]!=='--reset-password','Keine vorhandene Konfiguration fuer Passwort-Reset.');
 }
 if(fs.existsSync(key)){
   check(fs.statSync(key).size===32,'Schluesseldatei ist ungueltig. Keine Aenderungen vorgenommen.');
 }else{
   if(fs.existsSync(instances)){
     const list=read(instances);
     check(Array.isArray(list)&&list.length===0,'Schluessel fehlt und Instanzdaten existieren. Nicht neu erzeugt; Originalschluessel aus Sicherung wiederherstellen.');
   }
   fs.writeFileSync(key,crypto.randomBytes(32),{mode:0o600,flag:'wx'});
 }
 if(exists&&args[0]!=='--reset-password')return {created:false,reset:false,port:config.port};
 const password=crypto.randomBytes(18).toString('base64url');
 if(exists){
   config={...config,auth:passwordHash(password)};
 }else{
   const steam=args[0]||path.join(process.env.USERPROFILE||'C:\\Users\\Administrator','Documents','steamcmd','steamcmd.exe');
   config={steam,games:args[1]||'C:\\GameServers',importSat:args[2]||'C:\\satisfactoryserver',port:8766,auth:passwordHash(password)};
 }
 atomic(file,config);
 return {created:!exists,reset:exists,port:config.port,password};
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename)){
 try{
   const result=configure(path.resolve(import.meta.dirname,'..'),process.argv.slice(2));
   if(result.password)console.log('\nDashboard: http://127.0.0.1:'+result.port+'\nBenutzer: admin\n'+(result.reset?'Neues':'Einmalig angezeigtes')+' Passwort: '+result.password+'\nBitte sicher aufbewahren.\n');
   else console.log('Vorhandene Konfiguration geprueft. Passwort, Einstellungen und Instanzen bleiben erhalten.');
 }catch(err){console.error(err.message);process.exitCode=1;}
}
