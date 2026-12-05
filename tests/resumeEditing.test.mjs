import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackend} from '../backend/server.mjs';
import {getWorkspace,updateWorkspace} from '../backend/workspace.mjs';
import {createUser} from '../backend/auth.mjs';

const editor={id:1,username:'synthetic-editor',role:'editor'};
const report=status=>({id:`SYN-${status}`,status,version:1,week:'2026-12-01',end:'2026-12-08',narrative:'Synthetic preserved narrative',stats:{table:[],completed:[],gross:123,qty:2},serviceRevenue:{knownRevenue:123},allRevenue:{revenue:{knownRevenue:123}}});
const initialState=status=>({version:1,revision:0,rows:[],excluded:[],imports:[],hashes:[],logs:[],report:report(status),archivedReports:[]});

test('Opening editing archives the exact current report and unlocks the working source',async()=>{
 for(const status of ['draft','submitted','approved']){
  const app=await createBackend({databasePath:':memory:',initialState:initialState(status),catalog:[]});
  try{
   const actor=createUser(app.db,{username:'synthetic-editor',password:'Synthetic-Editing-Test-Only-2026',role:'editor'});
   const before=getWorkspace(app.db),next=structuredClone(before);
   next.archivedReports.push(next.report);next.report=null;
   const saved=await updateWorkspace(app.db,{expectedRevision:0,state:next,operation:'resume-editing'},actor,[]);
   assert.equal(saved.report,null);
   assert.equal(saved.revision,1);
   assert.deepEqual(saved.archivedReports,[before.report]);
   assert.deepEqual(saved.rows,before.rows);
   const sourceEdit=structuredClone(saved);sourceEdit.imports.push({name:'SYN-NEXT.csv'});
   assert.equal((await updateWorkspace(app.db,{expectedRevision:1,state:sourceEdit},actor,[])).revision,2);
   assert.deepEqual(saved.archivedReports[0],before.report);
  }finally{await app.close();}
 }
});

test('Opening editing requires editor authority and an unchanged archived report',async()=>{
 const app=await createBackend({databasePath:':memory:',initialState:initialState('draft'),catalog:[]});
 try{
  const current=getWorkspace(app.db),next=structuredClone(current);next.archivedReports.push(next.report);next.report=null;
  for(const role of ['viewer','reviewer'])await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:next,operation:'resume-editing'},{...editor,role},[]));
  const changed=structuredClone(next);changed.archivedReports[0].stats.gross=999;
  await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:changed,operation:'resume-editing'},editor,[]));
  const missing=structuredClone(next);missing.archivedReports=[];
  await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:missing,operation:'resume-editing'},editor,[]));
  const combined=structuredClone(next);combined.imports.push({name:'SYN-UNEXPECTED.csv'});
  await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:combined,operation:'resume-editing'},editor,[]));
  await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:1,state:next,operation:'resume-editing'},editor,[]));
  assert.deepEqual(getWorkspace(app.db),current);
 }finally{await app.close();}
});
