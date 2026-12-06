import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createBackend} from '../backend/server.mjs';
import {createUser} from '../backend/auth.mjs';
import {audit,openDatabase} from '../backend/database.mjs';
import {emptyWorkspace} from '../shared/domain/operationalState.mjs';

test('Notification HTTP feed keeps visibility, privacy, read state and transitions',async t=>{
 const root=await fs.mkdtemp(new URL('../.notification-test-',import.meta.url)),databasePath=path.join(root,'test.sqlite');
 let app=await createBackend({databasePath,initialState:emptyWorkspace(),catalog:[]});
 const users={};
 for(const role of ['admin','editor','reviewer','viewer'])users[role]=createUser(app.db,{username:`syn-${role}`,password:'Synthetic-Only-1234',role});
 let origin;
 const start=async()=>{await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));origin=`http://127.0.0.1:${app.server.address().port}`;};
 await start();
 const call=async(route,{method='GET',auth,body,headers={}}={})=>{
  const response=await fetch(origin+route,{method,headers:{...(method!=='GET'?{Origin:origin,'Content-Type':'application/json'}:{}),...(auth?{Cookie:auth.cookie,'X-CSRF-Token':auth.csrf}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:response.status,data:await response.json(),headers:response.headers};
 };
 const auth={};
 const feed=async(role='viewer')=>{const response=await call('/api/notifications',{auth:auth[role]});assert.equal(response.status,200);return response.data;};
 const put=async(state,role='editor',operation)=>call('/api/workspace',{method:'PUT',auth:auth[role],body:{expectedRevision:state.revision,state,operation}});
 const state=async()=>{const response=await call('/api/workspace',{auth:auth.editor});assert.equal(response.status,200);return response.data;};
 const save=async(mutator,role='editor',operation)=>{const next=await state();mutator(next);const response=await put(next,role,operation);assert.equal(response.status,200,JSON.stringify(response.data));return response.data;};
 try{
  await t.test('Feed and read require authentication and same-origin CSRF',async()=>{
   assert.equal((await call('/api/notifications')).status,401);
   assert.equal((await call('/api/notifications/read',{method:'POST',body:{throughId:0}})).status,401);
   for(const role of Object.keys(users)){
    const response=await call('/api/auth/login',{method:'POST',body:{username:`syn-${role}`,password:'Synthetic-Only-1234'}});
    assert.equal(response.status,200);
    auth[role]={cookie:response.headers.get('set-cookie').split(';')[0],csrf:response.data.csrf};
   }
   for(const headers of [{'X-CSRF-Token':''},{Origin:'http://invalid.test'},{Origin:''},{'Sec-Fetch-Site':'cross-site'}])assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{throughId:0},headers})).status,403);
   for(const body of [{throughId:-1},{throughId:1.5},{throughId:'1'},{throughId:0,extra:1},{}])assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body})).status,400);
   assert.equal((await feed()).items.length,0);
   assert.equal((await feed('admin')).items.length,4);
  });
  await t.test('Only committed changes publish safe registry titles; no-op emits nothing',async()=>{
   await save(s=>s.imports.push({name:'SYN-SOURCE-PRIVATE.xlsx',hash:'SYN-SOURCE-HASH'}));
   const first=await feed();assert.equal(first.items[0].type,'DATA_UPDATED');
   const count=first.unreadCount;
   await save(()=>{});assert.equal((await feed()).unreadCount,count);
   app.db.exec("CREATE TRIGGER fail_notification AFTER INSERT ON audit WHEN NEW.action='WORKSPACE_UPDATED' BEGIN SELECT RAISE(ABORT,'synthetic rollback'); END");
   const previous=await state();previous.imports.push({name:'SYN-ROLLBACK'});
   assert.equal((await put(previous)).status,500);
   assert.equal((await state()).revision,previous.revision);
   assert.equal((await feed()).unreadCount,count);
   app.db.exec('DROP TRIGGER fail_notification');
   const sensitive='SYN-PATIENT PID-SYN VISIT-SYN source.xlsx 987654321';
   audit(app.db,users.editor,'WORKSPACE_UPDATED',{sourceChanged:true,reportStatus:'approved',patient:sensitive});
   const current=await feed();assert.equal(current.items[0].type,'WORKSPACE_UPDATED');
   assert.equal(current.items[0].title,'Không gian làm việc đã được cập nhật');
   assert.deepEqual(Object.keys(current.items[0]).sort(),['createdAt','id','read','title','type']);
   assert.ok(!JSON.stringify(current).includes('SYN-'));
   for(const role of ['editor','reviewer'])assert.deepEqual(await feed(role),current);
  });
  await t.test('Actual report transitions distinguish submitted approved returned and reopened',async()=>{
   const latestType=async expected=>assert.equal((await feed()).items[0].type,expected);
   await save(s=>{s.report={status:'draft',week:'2026-01-01',end:'2026-01-08'};});await latestType('REPORT_CREATED');
   await save(s=>{s.report.narrative='Nhận xét giả lập.';});await latestType('REPORT_UPDATED');
   await save(s=>{s.report.status='submitted';});await latestType('REPORT_SUBMITTED');
   const before=await feed();await save(()=>{});assert.deepEqual(await feed(),before);
   await save(s=>{s.report.status='draft';s.report.version++;},'reviewer');await latestType('REPORT_RETURNED');
   await save(s=>{s.report.status='submitted';});await latestType('REPORT_SUBMITTED');
   await save(s=>{s.report.status='approved';},'reviewer');await latestType('REPORT_APPROVED');
   const approved=await feed();await save(()=>{});assert.deepEqual(await feed(),approved);
   const invalid=await state();invalid.report.narrative='SYN invalid';assert.equal((await put(invalid)).status,400);assert.deepEqual(await feed(),approved);
   await save(s=>{s.archivedReports=[s.report];s.report=null;},'editor','resume-editing');await latestType('REPORT_REOPENED');
  });
  await t.test('Review and account events are shared according to current role without login noise',async()=>{
   const value={label:'VU_INTERNAL',fingerprint:'SYN-REVIEW',reason:'Đối soát dữ liệu giả lập'};
   assert.equal((await call('/api/reviews',{method:'PUT',auth:auth.editor,body:{expectedRevision:0,key:'SYN-key',value}})).status,200);
   assert.equal((await feed()).items[0].type,'REVIEW_SAVED');
   const reviewed=await feed();assert.equal((await call('/api/reviews',{method:'PUT',auth:auth.editor,body:{expectedRevision:1,key:'SYN-key',value}})).status,200);assert.deepEqual(await feed(),reviewed);
   const viewer=await feed(),admin=await feed('admin');
   assert.equal((await call(`/api/admin/users/${users.viewer.id}`,{method:'PATCH',auth:auth.admin,body:{role:'viewer',active:true}})).status,200);
   assert.deepEqual(await feed('admin'),admin);
   assert.equal((await call('/api/admin/users',{method:'POST',auth:auth.admin,body:{username:'syn-added',password:'Synthetic-Only-1234',role:'viewer'}})).status,201);
   const created=await feed('admin');assert.equal(created.unreadCount,admin.unreadCount+1);assert.equal(created.items[0].type,'USER_CREATED');
   assert.deepEqual(await feed(),viewer);
   assert.ok(!JSON.stringify(created).includes('syn-added'));
   audit(app.db,users.admin,'LOGIN_FAILED',{username:'SYN-SECRET',ip:'SYN-IP'});audit(app.db,users.admin,'LOGIN');audit(app.db,users.admin,'LOGOUT');
   assert.deepEqual(await feed('admin'),created);
  });
  await t.test('Read watermark stays per account, rejects future and hidden IDs, survives restart',async()=>{
   const opened=await feed(),admin=await feed('admin');
   const hidden=admin.items.find(item=>item.type==='USER_CREATED').id;
   assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{throughId:hidden}})).status,400);
   assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{throughId:admin.latestId+1000}})).status,400);
   audit(app.db,users.editor,'REVIEW_SAVED',{patient:'SYN-PRIVATE'});
   const read=()=>call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{throughId:opened.latestId}});
   const result=await read();assert.equal(result.status,200);assert.equal(result.data.unreadCount,1);assert.equal(result.data.items[0].read,false);assert.ok(result.data.items.slice(1).every(item=>item.read));
   assert.deepEqual((await read()).data,result.data);
   assert.ok((await feed('editor')).unreadCount>1);
   await app.close();app=await createBackend({databasePath,catalog:[]});await start();
   assert.deepEqual(await feed(),result.data);
   assert.equal((await call('/api/notifications',{headers:{Cookie:'invalid'}})).status,401);
  });
  await t.test('Single-item read is protected, visible and isolated from every other notification and account',async()=>{
   audit(app.db,users.editor,'DATA_UPDATED');
   const selected=(await feed()).latestId;
   audit(app.db,users.editor,'REPORT_APPROVED');
   const before=await feed(),otherBefore=await feed('editor');
   const read=()=>call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{id:selected}});
   assert.equal((await call('/api/notifications/read',{method:'POST',body:{id:selected}})).status,401);
   for(const headers of [{'X-CSRF-Token':''},{Origin:'http://invalid.test'},{'Sec-Fetch-Site':'cross-site'}])assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{id:selected},headers})).status,403);
   for(const body of [{id:0},{id:-1},{id:1.5},{id:String(selected)},{id:selected,throughId:selected},{id:selected,extra:true}])assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body})).status,400);
   const hidden=(await feed('admin')).items.find(item=>item.type==='USER_CREATED').id;
   for(const id of [hidden,before.latestId+1000])assert.equal((await call('/api/notifications/read',{method:'POST',auth:auth.viewer,body:{id}})).status,400);
   const response=await read();assert.equal(response.status,200);
   assert.equal(response.data.unreadCount,before.unreadCount-1);
   assert.equal(response.data.items.find(item=>item.id===selected).read,true);
   assert.deepEqual(response.data.items.filter(item=>item.id!==selected),before.items.filter(item=>item.id!==selected));
   assert.deepEqual((await read()).data,response.data);assert.deepEqual(await feed('editor'),otherBefore);
  });
  await t.test('Device reports accept only whitelisted metadata and retry once per account event',async()=>{
   const eventId=crypto.randomUUID(),body={eventId,type:'DEVICE_RESULT_SAVED'};
   assert.equal((await call('/api/notifications/events',{method:'POST',body})).status,401);
   assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.viewer,body,headers:{'X-CSRF-Token':''}})).status,403);
   for(const invalid of [{...body,type:'REPORT_APPROVED'},{...body,patient:'SYN-PRIVATE'},{...body,eventId:'SYN-CASE-ID'}])assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.viewer,body:invalid})).status,400);
   const before=(await feed()).unreadCount;
   for(let i=0;i<2;i++)assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.viewer,body})).status,200);
   const after=await feed();assert.equal(after.unreadCount,before+1);assert.equal(after.items[0].title,'Thiết bị báo đã lưu kết quả siêu âm');
   assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.viewer,body:{eventId,type:'DEVICE_RESULT_REVIEWED'}})).status,409);
   for(const type of ['DEVICE_RESULT_REVIEWED','DEVICE_BRIEFING_UPDATED'])assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.editor,body:{eventId:crypto.randomUUID(),type}})).status,200);
   const beforeFailure=(await feed()).unreadCount;
   app.db.exec("CREATE TRIGGER fail_device AFTER INSERT ON audit WHEN NEW.action='DEVICE_RESULT_SAVED' BEGIN SELECT RAISE(ABORT,'synthetic rollback'); END");
   const retry={eventId:crypto.randomUUID(),type:'DEVICE_RESULT_SAVED'};
   assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.editor,body:retry})).status,500);
   assert.equal((await feed()).unreadCount,beforeFailure);
   app.db.exec('DROP TRIGGER fail_device');
   assert.equal((await call('/api/notifications/events',{method:'POST',auth:auth.editor,body:retry})).status,200);
   assert.equal((await feed()).unreadCount,beforeFailure+1);
  });
  await t.test('Feed stays bounded while unread count covers older events',async()=>{
   for(let i=0;i<55;i++)audit(app.db,users.editor,'REVIEW_SAVED');
   const all=await feed('editor');assert.equal(all.items.length,50);assert.ok(all.unreadCount>50);
   const response=await call('/api/notifications/read',{method:'POST',auth:auth.editor,body:{throughId:all.latestId}});
   assert.equal(response.status,200);assert.equal(response.data.unreadCount,0);
  });
 }finally{await app.close();await fs.rm(root,{recursive:true,force:true});}
});

test('Additive audit migration keeps legacy events generic and old records intact',async()=>{
 const root=await fs.mkdtemp(new URL('../.notification-migration-',import.meta.url)),filename=path.join(root,'legacy.sqlite');
 const legacy=new DatabaseSync(filename);
 legacy.exec("CREATE TABLE audit(id INTEGER PRIMARY KEY,time TEXT NOT NULL,user_id INTEGER,username TEXT NOT NULL,action TEXT NOT NULL,revision INTEGER,detail TEXT NOT NULL); INSERT INTO audit VALUES(1,'2026-01-01T00:00:00Z',NULL,'system','WORKSPACE_UPDATED',1,'{\"reportStatus\":\"approved\"}');");legacy.close();
 let db;
 try{db=openDatabase(filename);const row=db.prepare('SELECT * FROM audit').get();assert.equal(row.notification_type,'WORKSPACE_UPDATED');assert.equal(row.detail,'{"reportStatus":"approved"}');db.close();db=openDatabase(filename);assert.equal(db.prepare('SELECT count(*) AS n FROM audit').get().n,1);}
 finally{db?.close();await fs.rm(root,{recursive:true,force:true});}
});
