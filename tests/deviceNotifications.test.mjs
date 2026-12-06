import test from 'node:test';
import assert from 'node:assert/strict';
import {login,backendIdentity,subscribeBackendChanges} from '../src/features/backend/client.mjs';
import {queueDeviceNotification,flushDeviceNotifications,saveWithDeviceNotification,deviceNotificationStatus} from '../src/features/backend/deviceNotifications.mjs';

test('Device outbox keeps save success, privacy, account identity, retries and debouncing',async t=>{
 const originalFetch=globalThis.fetch,originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const storage=new Map(),sent=[];
 let userId=1,failure=false;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{get length(){return storage.size;},key:index=>[...storage.keys()][index],getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)}});
 globalThis.fetch=async(route,options={})=>{
  if(route==='/api/auth/login')return Response.json({user:{id:userId,username:'syn-user',role:'viewer'},csrf:'syn-csrf'});
  if(route==='/api/workspace')return Response.json({revision:0});
  if(route==='/api/reviews')return Response.json({revision:0,items:{}});
  if(route==='/api/notifications/events'){
   const event=JSON.parse(options.body);sent.push({userId,event});
   return failure?Response.json({error:'synthetic failure'},{status:503}):Response.json({ok:true});
  }
  throw Error('Unexpected endpoint');
 };
 const signIn=()=>login('syn-user','Synthetic-Only-1234');
 const queued=id=>[...storage].filter(([key])=>key.startsWith('CLINIC_NOTIFICATION_OUTBOX_V1_'+id+'_')).map(([,value])=>JSON.parse(value));
 let changes=0;const unsubscribe=subscribeBackendChanges(()=>changes++);
 try{
  await signIn();assert.equal(changes,0);
  failure=true;
  const record={patient:'SYN-PRIVATE',id:'SYN-CASE',transcript:'SYN-CLINICAL'};
  assert.equal(await saveWithDeviceNotification('DEVICE_RESULT_SAVED',async()=>record),record);
  await flushDeviceNotifications();assert.equal(queued(1).length,1);
  const first=queued(1)[0];assert.equal(first.type,'DEVICE_RESULT_SAVED');
  assert.ok(!JSON.stringify([...storage.values()]).includes('SYN-'));
  assert.deepEqual(Object.keys(sent[0].event).sort(),['eventId','type']);
  failure=false;await flushDeviceNotifications();assert.equal(queued(1).length,0);assert.equal(sent.at(-1).event.eventId,first.eventId);assert.equal(changes,1);
  const count=sent.length;
  await assert.rejects(()=>saveWithDeviceNotification('DEVICE_RESULT_REVIEWED',async()=>{throw Error('Synthetic store failed');}),/store failed/);
  assert.equal(sent.length,count);assert.equal(queued(1).length,0);
  let finish;
  const saving=saveWithDeviceNotification('DEVICE_RESULT_REVIEWED',()=>new Promise(resolve=>{finish=resolve;}));
  userId=2;await signIn();finish(record);assert.equal(await saving,record);await flushDeviceNotifications();
  assert.equal(sent.length,count);assert.equal(queued(1).length,1);assert.equal(queued(2).length,0);
  userId=1;await signIn();await flushDeviceNotifications();assert.equal(sent.at(-1).userId,1);assert.equal(sent.at(-1).event.type,'DEVICE_RESULT_REVIEWED');assert.equal(queued(1).length,0);
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1000});
  for(let i=0;i<5;i++)queueDeviceNotification('DEVICE_BRIEFING_UPDATED',backendIdentity(),1500);
  assert.equal(queued(1).length,1);const before=sent.length;
  await flushDeviceNotifications();assert.equal(sent.length,before);
  t.mock.timers.tick(1500);await flushDeviceNotifications();assert.equal(sent.length,before+1);assert.equal(queued(1).length,0);
  t.mock.timers.reset();
  globalThis.localStorage.setItem=()=>{throw Error('Synthetic storage full');};
  failure=true;
  assert.equal(await saveWithDeviceNotification('DEVICE_RESULT_SAVED',async()=>record),record);
  await flushDeviceNotifications();assert.deepEqual(deviceNotificationStatus(),{pending:1,error:true});
  failure=false;await flushDeviceNotifications();assert.deepEqual(deviceNotificationStatus(),{pending:0,error:false});assert.equal(sent.at(-1).event.type,'DEVICE_RESULT_SAVED');
 }finally{unsubscribe();t.mock.timers.reset();globalThis.fetch=originalFetch;if(originalStorage===undefined)delete globalThis.localStorage;else Object.defineProperty(globalThis,'localStorage',originalStorage);}
});
