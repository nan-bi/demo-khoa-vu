import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createBackend} from '../backend/server.mjs';
import {createUser,createSession} from '../backend/auth.mjs';
import {SESSION_COOKIE} from '../shared/config/legacyCompatibility.mjs';
import {createPreviewServer} from '../scripts/runtime/serve-dist.mjs';
import {requestGuard} from '../backend/http-security.mjs';

test('HTTP boundaries reject rebinding, foreign origins, unprotected speech and private files',async t=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'clinic-security-'));
 const dist=path.join(root,'dist'),privateDir=path.join(root,'private');
 await mkdir(path.join(dist,'assets'),{recursive:true});await mkdir(privateDir);
 for(const [file,data] of [['index.html','<h1>Synthetic dashboard</h1>'],['assets/app.js','export const synthetic=true;'],['.env','SYNTHETIC_PRIVATE'],['records.json','SYNTHETIC_PRIVATE'],['backup.sqlite','SYNTHETIC_PRIVATE'],['assets/app.js.map','SYNTHETIC_PRIVATE']])await writeFile(path.join(dist,file),data);
 await writeFile(path.join(privateDir,'private.js'),'SYNTHETIC_PRIVATE');
 await symlink(privateDir,path.join(dist,'assets','linked'),'junction');
 const app=await createBackend({databasePath:':memory:',dist});
 const user=createUser(app.db,{username:'synthetic',password:'Synthetic-Test-1234',role:'editor'}),session=createSession(app.db,user);
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
 const port=app.server.address().port,origin=`http://127.0.0.1:${port}`,cookie=`${SESSION_COOKIE}=${session.token}`;
 const request=(route,{method='GET',headers={},body}={})=>new Promise((resolve,reject)=>{
  const req=http.request(origin+route,{method,headers},res=>{let text='';res.setEncoding('utf8');res.on('data',chunk=>{text+=chunk;});res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text}));});
  req.on('error',reject);req.end(body);
 });
 try{
  await t.test('untrusted host cannot access the dashboard or an authenticated API',async()=>{
   for(const route of ['/','/api/workspace'])assert.equal((await request(route,{headers:{Host:`attacker.invalid:${port}`,Cookie:cookie}})).status,403);
  });
  await t.test('foreign origin cannot read authenticated data even without fetch metadata',async()=>{
   assert.equal((await request('/api/workspace',{headers:{Cookie:cookie,Origin:'https://attacker.invalid'}})).status,403);
   assert.equal((await request('/api/workspace',{headers:{Cookie:cookie,Origin:'null'}})).status,403);
   assert.equal((await request('/api/workspace',{headers:{Cookie:cookie,Origin:origin}})).status,200);
  });
  await t.test('origin validation includes scheme and handles malformed input as a forbidden request',async()=>{
   for(const Origin of [origin.replace('http:','https:'),origin.replace('127.0.0.1','localhost'),'invalid-origin'])assert.equal((await request('/api/auth/logout',{method:'POST',headers:{Cookie:cookie,Origin,'Content-Type':'application/json','X-CSRF-Token':session.csrf},body:'{}'})).status,403);
  });
  await t.test('malformed login bodies are client errors and lookalike JSON content types are rejected',async()=>{
   for(const body of ['null','[]','"synthetic"'])assert.equal((await request('/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body})).status,400);
   assert.equal((await request('/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/jsonp'},body:'{}'})).status,415);
  });
  await t.test('speech transcription requires the session CSRF token',async()=>{
   for(const token of [undefined,'synthetic-wrong']){
    const headers={Cookie:cookie,Origin:origin,'Content-Type':'audio/wav','Content-Length':'45',...(token?{'X-CSRF-Token':token}:{})};
    assert.equal((await request('/speech-api/transcribe',{method:'POST',headers,body:Buffer.alloc(45)})).status,403);
   }
  });
  await t.test('only public shell assets are served and symlinks cannot escape the build directory',async()=>{
   assert.equal((await request('/')).status,200);assert.equal((await request('/assets/app.js')).status,200);
   for(const route of ['/.env','/records.json','/backup.sqlite','/assets/app.js.map','/assets/linked/private.js']){
    const res=await request(route);assert.ok([403,404].includes(res.status),route);assert.equal(res.text.includes('SYNTHETIC_PRIVATE'),false);
   }
  });
  await t.test('all responses suppress storage and referrer disclosure',async()=>{
   for(const route of ['/','/assets/app.js','/missing','/api/workspace','/speech-api/health']){
    const res=await request(route);assert.equal(res.headers['cache-control'],'no-store');assert.equal(res.headers['referrer-policy'],'no-referrer');assert.equal(res.headers['x-content-type-options'],'nosniff');
   }
  });
 }finally{await app.close();await rm(root,{recursive:true,force:true});}
});

test('static preview cannot proxy speech or expose evaluation data without authentication',async()=>{
 const server=createPreviewServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;
 try{
  for(const route of ['/api/workspace','/speech-api/health','/speech-test/index.html','/speech-test/audio/synthetic.wav']){
   const response=await fetch(origin+route);assert.equal(response.status,403);assert.equal(response.headers.get('cache-control'),'no-store');
  }
 }finally{server.closeIdleConnections();await new Promise(resolve=>server.close(resolve));}
});

test('explicit deployment origin is exact and forwarded headers cannot authorize another host',()=>{
 const guard=requestGuard('https://dashboard.example');
 const request={method:'POST',url:'/api/workspace',headers:{host:'dashboard.example',origin:'https://dashboard.example'},socket:{localPort:4180}};
 assert.doesNotThrow(()=>guard(request));
 for(const headers of [{host:'attacker.invalid',origin:'https://attacker.invalid','x-forwarded-host':'dashboard.example'},{host:'dashboard.example',origin:'http://dashboard.example'},{host:'dashboard.example',origin:'https://dashboard.example:444'}])assert.throws(()=>guard({...request,headers}),error=>error.status===403);
 for(const origin of ['http://dashboard.example','https://user:password@dashboard.example','https://dashboard.example/path'])assert.throws(()=>requestGuard(origin));
});
