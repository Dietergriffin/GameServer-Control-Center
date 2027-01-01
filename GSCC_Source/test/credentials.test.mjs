import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {passwordHash} from '../src/core.mjs';
const base=path.resolve(import.meta.dirname,'..');
// Match the exact PowerShell/.NET regular expression contract on real setup stdout.
function extractPatterns() {
 const s=fs.readFileSync(path.join(base,'installer','CredentialsDialog.ps1'),'utf8');
 const regexes=[...s.matchAll(/\[regex\]::Match\(\$Output,'([^']+)'\)/g)].map(m=>new RegExp(m[1].replace('(?m)',''),'m'));
 assert.equal(regexes.length,2);
 return regexes;
}
test('new and reset credentials match the dialog parser, not stored as plaintext',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gscc-credentials-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.cpSync(path.join(base,'src'),path.join(dir,'src'),{recursive:true});
 const script=path.join(dir,'src','setup.mjs');
 const [secretRe,urlRe]=extractPatterns();let priorSecret;
 for(const args of [[],['--reset-password']]){
  const output=execFileSync(process.execPath,[script,...args],{encoding:'utf8'});
  const secret=secretRe.exec(output)?.groups?.value,url=urlRe.exec(output)?.groups?.value;
  assert.ok(secret&&secret.length>=20);assert.equal(url,'http://127.0.0.1:8766');assert.notEqual(secret,priorSecret);priorSecret=secret;
  const configText=fs.readFileSync(path.join(dir,'data','config.json'),'utf8');assert.ok(!configText.includes(secret));
  const config=JSON.parse(configText);assert.equal(passwordHash(secret,config.auth.salt).hash,config.auth.hash);
 }
 const noChange=execFileSync(process.execPath,[script],{encoding:'utf8'});assert.equal(secretRe.exec(noChange),null);
});
