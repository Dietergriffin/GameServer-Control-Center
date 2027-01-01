import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';import crypto from 'node:crypto';import {spawn} from 'node:child_process';import {passwordHash} from '../src/core.mjs';
test('HTTP smoke: login, CSRF, local host, static UI, unauthenticated API rejection',async t=>{
 let root=fs.mkdtempSync(path.join(os.tmpdir(),'gscc-http-'));let server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));let port=server.address().port;await new Promise(r=>server.close(r));
 fs.cpSync(path.resolve(import.meta.dirname,'../src'),path.join(root,'src'),{recursive:true});fs.cpSync(path.resolve(import.meta.dirname,'../public'),path.join(root,'public'),{recursive:true});fs.mkdirSync(path.join(root,'data'));
 fs.writeFileSync(path.join(root,'data','key'),crypto.randomBytes(32));fs.writeFileSync(path.join(root,'data','config.json'),JSON.stringify({steam:path.join(root,'steam.exe'),games:path.join(root,'games'),importSat:path.join(root,'sat'),port,auth:passwordHash('test-password')})); // Keep the child working directory outside the disposable fixture: on Windows
 // PowerShell host scans can briefly retain their inherited working directory.
 let p=spawn(process.execPath,[path.join(root,'src','server.mjs')],{cwd:os.tmpdir(),stdio:['ignore','pipe','pipe']});
 let closed=new Promise(resolve=>p.once('close',resolve));
 t.after(async()=>{if(p.exitCode===null&&p.signalCode===null)p.kill();await closed;fs.rmSync(root,{recursive:true,force:true,maxRetries:15,retryDelay:100});});
 await new Promise((ok,no)=>{const timeout=setTimeout(()=>no(Error('server timeout')),10000);p.stdout.on('data',d=>{if(String(d).includes('GSCC läuft')){clearTimeout(timeout);ok();}});p.on('exit',n=>{clearTimeout(timeout);no(Error('server exited '+n));});});
 let base='http://127.0.0.1:'+port;
 let r=await fetch(base+'/');assert.equal(r.status,200);assert.match(await r.text(),/GameServer Control Center/);
 r=await fetch(base+'/api/state');assert.equal(r.status,401);
 let post=(route,data,extra={})=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:base,...extra},body:JSON.stringify(data)});
 r=await post('/api/login',{user:'admin',password:'wrong'});assert.equal(r.status,401);
 r=await post('/api/login',{user:'admin',password:'test-password'});assert.equal(r.status,200);let cookie=r.headers.get('set-cookie').split(';')[0],{csrf}=await r.json();assert.ok(csrf);
 r=await fetch(base+'/api/state',{headers:{Cookie:cookie}});assert.equal(r.status,200);let state=await r.json();assert.ok(state.catalog.satisfactory);
 assert.equal(typeof state.providers.curseforge.configured,'boolean');assert.equal('key' in state.providers.curseforge,false);
 if(!state.providers.curseforge.configured){r=await fetch(base+'/api/modrinth/search?provider=curseforge&type=modpack&query=Create+Live+4',{headers:{Cookie:cookie}});assert.equal(r.status,200);let search=await r.json();assert.equal(search.requiresKey,true);assert.equal(search.relatedLinks[0].serverFileId,4615389);r=await fetch(base+'/api/modrinth/search?provider=curseforge&type=modpack',{headers:{Cookie:cookie}});assert.deepEqual((await r.json()).relatedLinks,[]);}
 r=await fetch(base+'/api/providers/curseforge');assert.equal(r.status,401);
 r=await post('/api/providers/curseforge',{action:'remove'},{Cookie:cookie});assert.equal(r.status,400);
 r=await post('/api/providers/curseforge',{action:'save',key:'bad\nkey'},{Cookie:cookie,'X-CSRF-Token':csrf});assert.equal(r.status,400);
 const pack=Buffer.from('UEsDBBQAAAAIANqLIV6lXGmYKAAAACYAAAATAAAAbW9kcmludGguaW5kZXguanNvbqtWSk/MTVWyUsrNzEtNLkpMK1HSUUrLL8pNLAlLLSrOzM9TsjKsBQBQSwMEFAAAAAgA2oshXkfd3HkEAAAAAgAAACAAAABzZXJ2ZXItb3ZlcnJpZGVzL2NvbmZpZy90ZXN0LnR4dMvPBgBQSwECFAMUAAAACADaiyFepVxpmCgAAAAmAAAAEwAAAAAAAAAAAAAAgAEAAAAAbW9kcmludGguaW5kZXguanNvblBLAQIUAxQAAAAIANqLIV5H3dx5BAAAAAIAAAAgAAAAAAAAAAAAAACAAVkAAABzZXJ2ZXItb3ZlcnJpZGVzL2NvbmZpZy90ZXN0LnR4dFBLBQYAAAAAAgACAI8AAACbAAAAAAA=','base64');
 const upload=(extra={})=>fetch(base+'/api/pack-import',{method:'POST',headers:{'Content-Type':'application/zip','Origin':base,'Cookie':cookie,'X-Package-Name':'test.zip','X-Confirm-Import':'yes',...extra},body:pack});
 r=await upload();assert.equal(r.status,400);
 r=await upload({'X-CSRF-Token':csrf});assert.equal(r.status,201);let imported=await r.json();assert.ok(imported.imported);assert.deepEqual(fs.readFileSync(path.join(imported.dir,'serverpack.zip')),pack);
 r=await post('/api/logout',{}, {Cookie:cookie});assert.equal(r.status,400);
 r=await post('/api/logout',{}, {Cookie:cookie,'X-CSRF-Token':csrf,Origin:'http://evil.test'});assert.equal(r.status,400);
 r=await post('/api/logout',{}, {Cookie:cookie,'X-CSRF-Token':csrf});assert.equal(r.status,200);
 r=await fetch(base+'/api/state',{headers:{Cookie:cookie}});assert.equal(r.status,401);
});
