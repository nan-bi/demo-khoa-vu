import test from 'node:test';
import assert from 'node:assert/strict';

async function fixture(t){
 const original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original;});
 const client=await import('../src/features/backend/client.mjs?test='+crypto.randomUUID());
 const state={owner:'first',revision:20,expired:false,failWorkspace:false,pending:null,writes:0};
 globalThis.fetch=async(route,options={})=>{
  if(options.method==='PUT')state.writes++;
  if(state.expired)return Response.json({error:'Session expired'},{status:401});
  if(route==='/api/auth/login'||route==='/api/auth/session')return Response.json({user:{username:state.owner,role:'editor'},csrf:'synthetic-'+state.owner});
  if(route==='/api/workspace'){
   if(state.pending)return await state.pending;
   if(state.failWorkspace)return Response.json({error:'Temporary failure'},{status:503});
   return Response.json({revision:state.revision,rows:[{order_id:'SYN-'+state.owner}]});
  }
  if(route==='/api/reviews')return Response.json({version:1,revision:state.revision,items:{synthetic:{reviewer:state.owner}}});
  throw Error('Unexpected test endpoint');
 };
 await client.login('synthetic','Synthetic-Test-1234');
 return {client,state};
}

test('expired sessions clear identity, CSRF, workspace and reviews from client memory',async t=>{
 const {client,state}=await fixture(t);state.expired=true;
 await assert.rejects(()=>client.request('/api/auth/session'),error=>error.status===401);
 assert.equal(client.backendUser(),null);assert.equal(client.backendState(),null);
 assert.deepEqual(client.csrfHeaders(),{});assert.deepEqual(client.backendReviews().items,{});
 assert.equal(client.backendRole(),'Chỉ xem');
});

test('a new login accepts the current workspace revision instead of retaining an older session cache',async t=>{
 const {client,state}=await fixture(t);state.owner='second';state.revision=1;
 await client.login('synthetic-second','Synthetic-Test-1234');
 assert.equal(client.backendUser().username,'second');
 assert.deepEqual(client.backendState().rows,[{order_id:'SYN-second'}]);
 assert.equal(client.backendReviews().items.synthetic.reviewer,'second');
});

test('failed session initialization leaves no partially authenticated identity or cached reviews',async t=>{
 const {client,state}=await fixture(t);state.owner='second';state.failWorkspace=true;
 await assert.rejects(()=>client.login('synthetic-second','Synthetic-Test-1234'),error=>error.status===503);
 assert.equal(client.backendUser(),null);assert.equal(client.backendState(),null);
 assert.deepEqual(client.csrfHeaders(),{});assert.deepEqual(client.backendReviews().items,{});
});

test('a response started before expiry cannot restore sensitive data after the session has been cleared',async t=>{
 const {client,state}=await fixture(t);let finish;
 state.pending=new Promise(resolve=>{finish=resolve;});
 const pending=client.loadWorkspace();state.expired=true;
 await assert.rejects(()=>client.request('/api/auth/session'),error=>error.status===401);
 finish(Response.json({revision:99,rows:[{order_id:'SYN-LATE'}]}));
 await assert.rejects(()=>pending,error=>error.status===401);
 assert.equal(client.backendState(),null);
});

test('a stale unauthorized response cannot invalidate a newer authenticated session',async t=>{
 const {client,state}=await fixture(t);let finish;
 state.pending=new Promise(resolve=>{finish=resolve;});const pending=client.loadWorkspace();
 state.pending=null;state.owner='second';await client.login('second','Synthetic-Test-1234');
 finish(Response.json({error:'Old session expired'},{status:401}));
 await assert.rejects(()=>pending,error=>error.status===401);
 assert.equal(client.backendUser().username,'second');
});

test('an edit prepared in an earlier session is never submitted with the next user session',async t=>{
 const {client,state}=await fixture(t);let release,started;
 const editing=new Promise(resolve=>{started=resolve;});
 const pending=client.saveWorkspace(20,async current=>{started();await new Promise(resolve=>{release=resolve;});return current;});
 await editing;state.owner='second';await client.login('second','Synthetic-Test-1234');release();
 await assert.rejects(()=>pending,error=>error.status===401);
 assert.equal(state.writes,0);
});

test('notification observers run only for writes and cannot fail a committed request',async t=>{
 const {client}=await fixture(t);let observed=0;
 globalThis.fetch=async()=>Response.json({ok:true});
 const first=client.subscribeBackendChanges(()=>{throw Error('Synthetic observer failed');});
 const second=client.subscribeBackendChanges(()=>observed++);
 const third=client.subscribeBackendChanges(async()=>{throw Error('Synthetic async observer failed');});
 try{
  for(const route of ['/api/data/overview','/api/calculation/compare','/api/notifications/read'])assert.deepEqual(await client.request(route,{method:'POST',body:'{}'}),{ok:true});
  assert.equal(observed,0);
  for(const [route,method] of [['/api/workspace','PUT'],['/api/reviews','PUT'],['/api/admin/users','POST'],['/api/admin/users/1','PATCH'],['/api/admin/users/1/reset-password','POST'],['/api/notifications/events','POST']])assert.deepEqual(await client.request(route,{method,body:'{}'}),{ok:true});
  assert.equal(observed,6);
 }finally{first();second();third();}
});
