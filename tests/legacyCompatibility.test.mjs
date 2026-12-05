import legacyLabels from '../shared/config/legacyDomainLabels.json' with {type:'json'};
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {LEGACY_IDENTIFIERS,runtimeEnvironment,readCompatibleStorage,SESSION_COOKIE,sessionToken} from '../shared/config/legacyCompatibility.mjs';
import {backendDatabasePath} from '../backend/runtime-config.mjs';
import {openDatabase} from '../backend/database.mjs';
import {createUser,createSession,getSession} from '../backend/auth.mjs';
import {REPORT_KEY,readReport,transactReport,initializeReport} from '../src/features/reports/storage/reportStore.mjs';
import {BACKUP_FORMAT,createBackupPayload,parseBackupPayload} from '../src/features/reports/storage/workspaceBackup.mjs';
import {resolveDeptCode} from '../shared/domain/departmentConstants.mjs';
import {computeStandardGiaoBan} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {createBackend} from '../backend/server.mjs';
import {readWorkspaceIdb,writeWorkspaceIdb} from '../src/features/reports/storage/workspaceIdb.mjs';

const workspace=revision=>({version:1,revision,rows:[{order_id:'SYN-OLD-1'}],excluded:[],imports:[],hashes:[],logs:[],report:null});
const memory=entries=>{const values=new Map(entries);return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};

test('new environment settings take priority and old settings still work',()=>{
 const legacy=LEGACY_IDENTIFIERS.environmentPrefix;
 for(const name of ['DB','HOST','PORT','PYTHON','SECURE_COOKIE']){
  assert.equal(runtimeEnvironment(name,{[legacy+name]:'old'}),'old');
  assert.equal(runtimeEnvironment(name,{[legacy+name]:'old',['CLINIC_'+name]:'new'}),'new');
 }
});

test('current session cookie takes priority over the legacy cookie regardless of header order',()=>{
 const current=`${SESSION_COOKIE}=synthetic-current`,legacy=`${LEGACY_IDENTIFIERS.sessionCookie}=synthetic-legacy`;
 for(const header of [`${current}; ${legacy}`,`${legacy}; ${current}`]){
  assert.equal(sessionToken(header),'synthetic-current');
 }
 assert.equal(sessionToken(legacy),'synthetic-legacy');
 assert.equal(sessionToken(`unrelated_${SESSION_COOKIE}=synthetic-unrelated`),undefined);
 assert.equal(sessionToken(),undefined);
});

test('default database retains old accounts, sessions and workspace without creating an empty replacement',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'clinic-compat-'));
 try{
  await mkdir(path.join(root,'backend/data'),{recursive:true});
  const current=path.join(root,'backend/data/clinic.sqlite'),legacy=path.join(root,'backend/data',LEGACY_IDENTIFIERS.databaseFile);
  assert.equal(backendDatabasePath(root,{}),current);
  let db=openDatabase(legacy);
  const user=createUser(db,{username:'synthetic',password:'Synthetic-Test-1234',role:'editor'}),session=createSession(db,user);
  db.prepare('INSERT INTO workspace(id,revision,payload,updated_at) VALUES(1,?,?,?)').run(7,JSON.stringify(workspace(7)),new Date().toISOString());
  db.close();
  assert.equal(backendDatabasePath(root,{}),legacy);
  db=openDatabase(backendDatabasePath(root,{}));
  try{
   assert.equal(getSession(db,`${LEGACY_IDENTIFIERS.sessionCookie}=${session.token}`).user.username,'synthetic');
   assert.equal(getSession(db,`${SESSION_COOKIE}=${session.token}`).user.username,'synthetic');
   assert.equal(db.prepare('SELECT revision FROM workspace WHERE id=1').get().revision,7);
  }finally{db.close();}
  db=openDatabase(current);db.close();
  assert.equal(backendDatabasePath(root,{}),current);
  assert.equal(backendDatabasePath(root,{[LEGACY_IDENTIFIERS.environmentPrefix+'DB']:legacy}),legacy);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('legacy local report is readable and subsequent writes use the new key',()=>{
 const raw=JSON.stringify(workspace(7)),storage=memory([[LEGACY_IDENTIFIERS.reportKey,raw]]);
 assert.deepEqual(readReport(storage),workspace(7));
 transactReport(storage,7,state=>({...state,rows:[...state.rows,{order_id:'SYN-NEW-2'}]}));
 assert.equal(readReport(storage).revision,8);
 assert.equal(storage.getItem(LEGACY_IDENTIFIERS.reportKey),raw);
 assert.equal(JSON.parse(storage.getItem(REPORT_KEY)).rows.length,2);
 for(const key of [LEGACY_IDENTIFIERS.reviewsKey,LEGACY_IDENTIFIERS.operationsKey]){
  const store=memory([[key,'old'],['new','current']]);
  assert.equal(readCompatibleStorage(store,'new',key),'current');
  assert.equal(readCompatibleStorage(store,'missing',key),'old');
 }
});

test('legacy backups restore full state and export using the new format',()=>{
 const reviews={version:1,revision:2,items:{synthetic:{label:'VU_INTERNAL'}}};
 const parsed=parseBackupPayload(JSON.stringify({format:LEGACY_IDENTIFIERS.backupFormat,workspace:workspace(7),reviews}));
 assert.deepEqual(parsed.workspace,workspace(7));
 assert.deepEqual(parsed.reviews,reviews);
 assert.equal(createBackupPayload(parsed.workspace,parsed.reviews).format,BACKUP_FORMAT);
});

test('HTTP upgrades an existing session cookie and logout revokes both cookie names',async()=>{
 const app=await createBackend({databasePath:':memory:',secureCookie:true});
 try{
  const user=createUser(app.db,{username:'synthetic',password:'Synthetic-Test-1234',role:'editor'}),session=createSession(app.db,user);
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${app.server.address().port}`;
  const response=await fetch(origin+'/api/auth/session',{headers:{Cookie:`${LEGACY_IDENTIFIERS.sessionCookie}=${session.token}`}});
  assert.equal(response.status,200);
  const cookies=response.headers.getSetCookie();
  assert.ok(cookies.some(value=>value.startsWith(`${SESSION_COOKIE}=${session.token};`)&&value.endsWith('; Secure')));
  assert.ok(cookies.some(value=>value.startsWith(`${LEGACY_IDENTIFIERS.sessionCookie}=;`)&&value.includes('Max-Age=0')));
  const logout=await fetch(origin+'/api/auth/logout',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:`${SESSION_COOKIE}=${session.token}`,'X-CSRF-Token':session.csrf},body:'{}'});
  assert.equal(logout.status,200);
  assert.equal(logout.headers.getSetCookie().length,2);
  for(const name of [SESSION_COOKIE,LEGACY_IDENTIFIERS.sessionCookie])assert.equal(getSession(app.db,`${name}=${session.token}`),null);
 }finally{await app.close();}
});

test('old department and site labels retain revenue grouping with generic output labels',()=>{
 assert.equal(resolveDeptCode(Object.keys(legacyLabels.departmentNames)[0]),'VU');
 assert.equal(resolveDeptCode('Khoa Một'),'VU');
 const rows=[...Object.keys(legacyLabels.sites),'Khu vực Một','Khu vực Hai'].map(performing_room=>({performing_room,ordering_dept:'KSKTQ',completed_gross_vnd:100}));
 const result=computeStandardGiaoBan({rows});
 assert.deepEqual(result.ksktqSites,{'Khu vực Một':200,'Khu vực Hai':400,'Chưa rõ địa điểm':0});
});

test('unreadable legacy IndexedDB blocks initialization without writing demo state',async()=>{
 const saved={storage:globalThis.localStorage,indexedDB:globalThis.indexedDB,locks:globalThis.navigator.locks};
 let writes=0;
 globalThis.localStorage={getItem:()=>null,setItem:()=>{writes++;}};
 globalThis.indexedDB={open:()=>{throw Error('Synthetic storage failure');}};
 Object.defineProperty(globalThis.navigator,'locks',{configurable:true,value:{request:async(name,fn)=>fn()}});
 try{await assert.rejects(initializeReport(workspace(0)),/Synthetic storage failure/);assert.equal(writes,0);}
 finally{
  globalThis.localStorage=saved.storage;globalThis.indexedDB=saved.indexedDB;
  Object.defineProperty(globalThis.navigator,'locks',{configurable:true,value:saved.locks});
 }
});

function indexedStore(entries=[]){
 const databases=new Map(entries.map(([name,key,value])=>[name,new Map([[key,value]])]));
 const opened=[],writes=[];
 const factory={open(name){
  opened.push(name);const request={};
  queueMicrotask(()=>{
   const existing=databases.has(name),values=databases.get(name)||new Map();
   let aborted=false;
   const db={objectStoreNames:{contains:()=>existing||databases.has(name)},close(){},
    createObjectStore(){databases.set(name,values);},
    transaction(){const tx={objectStore:()=>({
     get(key){const read={};setImmediate(()=>{read.result=values.get(key);read.onsuccess?.();tx.oncomplete?.();});return read;},
     put(value,key){writes.push({name,key,value});values.set(key,value);setImmediate(()=>tx.oncomplete?.());}
    })};return tx;}
   };
   request.result=db;request.transaction={abort(){aborted=true;request.error={name:'AbortError'};request.onerror?.();}};
   if(!existing)request.onupgradeneeded?.();
   if(!aborted)request.onsuccess?.();
  });
  return request;
 }};
 return {factory,databases,opened,writes};
}

test('legacy IndexedDB data survives migration and subsequent writes use the neutral database',async()=>{
 const h=indexedStore([[LEGACY_IDENTIFIERS.workspaceDatabase,LEGACY_IDENTIFIERS.reportKey,workspace(7)]]);
 assert.deepEqual(await readWorkspaceIdb(h.factory),workspace(7));
 await writeWorkspaceIdb(workspace(8),h.factory);
 assert.deepEqual(await readWorkspaceIdb(h.factory),workspace(8));
 assert.deepEqual(h.databases.get(LEGACY_IDENTIFIERS.workspaceDatabase).get(LEGACY_IDENTIFIERS.reportKey),workspace(7));
 assert.equal(h.writes.length,1);
 assert.equal(h.writes[0].name,'clinic-workspace-db');
 assert.equal(h.writes[0].key,REPORT_KEY);
});

test('fresh IndexedDB does not create a legacy database just to probe for old data',async()=>{
 const h=indexedStore();
 assert.equal(await readWorkspaceIdb(h.factory),null);
 assert.equal(h.databases.has(LEGACY_IDENTIFIERS.workspaceDatabase),false);
 await writeWorkspaceIdb(workspace(1),h.factory);
 assert.deepEqual(await readWorkspaceIdb(h.factory),workspace(1));
});
