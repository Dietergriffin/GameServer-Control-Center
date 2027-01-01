import fs from 'node:fs';
import path from 'node:path';
import {atomic,secretBox,check} from './core.mjs';
// This file remains within the protected GSCC data directory and is never
// included in the public state, API responses, logs, backups or distributions.
export class ProviderCredentials {
 constructor(root,environment=process.env){
  this.file=path.join(root,'data','provider-credentials.json');
  this.box=secretBox(fs.readFileSync(path.join(root,'data','key')));
  this.environment=environment;this.saved='';this.damaged=false;
  if(fs.existsSync(this.file)){try{const d=JSON.parse(fs.readFileSync(this.file,'utf8'));const v=this.box.open(d.sealed);check(typeof v.curseforge==='string','Invalid credential');this.saved=v.curseforge;}catch{this.damaged=true;}}
 }
 key(){return this.saved||String(this.environment.GSCC_CURSEFORGE_API_KEY||'');}
 status(){return {configured:!!this.key(),source:this.saved?'local':this.key()?'environment':'none',damaged:this.damaged};}
 async save(key,verify){
  check(typeof key==='string'&&key.length>=8&&key.length<=512&&/^[\x21-\x7e]+$/.test(key),'API-Key ungültig. Bitte den offiziellen Schlüssel ohne Leerzeichen eingeben.');
  await verify(key); // An unsuccessful check must not replace the previous key.
  atomic(this.file,{schema:1,sealed:this.box.seal({curseforge:key})});
  this.saved=key;this.damaged=false;return this.status();
 }
 remove(){if(fs.existsSync(this.file))fs.unlinkSync(this.file);this.saved='';this.damaged=false;return this.status();}
}
