import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDatabase} from '../backend/database.mjs';
import {createUser} from '../backend/auth.mjs';

test('unified launcher respects the configured port and disables stale speech credentials in manual mode',{timeout:15000},async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'clinic-launcher-')),database=path.join(root,'synthetic.sqlite');
 const env={...process.env,CLINIC_DB:database,CLINIC_PORT:'0',DISABLE_LOCAL_AI:'1',VU_VOICE_KEY:'synthetic-stale-key'};
 delete env.CLINIC_ORIGIN;delete env.CLINIC_HOST;
 const child=spawn(process.execPath,[fileURLToPath(new URL('../scripts/runtime/start-dashboard-speech.mjs',import.meta.url))],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let output='';
 try{
  const origin=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Launcher readiness timed out')),10000);
   const fail=error=>{clearTimeout(timer);reject(error);};
   child.once('error',fail);child.once('exit',code=>fail(Error('Launcher exited before readiness: '+code)));
   child.stdout.on('data',chunk=>{output+=chunk;const match=output.match(/http:\/\/127\.0\.0\.1:(\d+)\//u);if(match){clearTimeout(timer);resolve(match[0].slice(0,-1));}});
   child.stderr.resume();
  });
  assert.notEqual(new URL(origin).port,'0');assert.notEqual(new URL(origin).port,'4180');
  assert.equal((await fetch(origin+'/api/health')).status,200);
  const db=openDatabase(database);try{createUser(db,{username:'synthetic',password:'Synthetic-Test-1234',role:'viewer'});}finally{db.close();}
  const login=await fetch(origin+'/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({username:'synthetic',password:'Synthetic-Test-1234'})});
  assert.equal(login.status,200);
  const response=await fetch(origin+'/speech-api/health',{headers:{Cookie:login.headers.getSetCookie()[0].split(';')[0]}});
  assert.equal(response.status,503);assert.match((await response.json()).error,/local chưa bật/u);
  assert.doesNotMatch(output,/Cloud Voice-Only|synthetic-stale-key/u);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
  await rm(root,{recursive:true,force:true});
 }
});
