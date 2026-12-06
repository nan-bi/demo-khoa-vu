import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationDestination,openNotification} from '../src/features/backend/notificationNavigation.mjs';

test('Notification destinations reuse existing pages without arbitrary links or clinical identifiers',()=>{
 const expected={DATA_UPDATED:'detail',REPORT_CREATED:'report',REPORT_UPDATED:'report',REPORT_SUBMITTED:'report',REPORT_APPROVED:'report',REPORT_RETURNED:'report',REPORT_REOPENED:'report',WORKSPACE_UPDATED:'history',REVIEW_SAVED:'reconcile',DEVICE_BRIEFING_UPDATED:'report'};
 for(const [type,page] of Object.entries(expected))assert.equal(notificationDestination(type).page,page,type);
 for(const type of ['DEVICE_RESULT_SAVED','DEVICE_RESULT_REVIEWED']){
  const target=notificationDestination(type);assert.equal(target.page,'speech');assert.equal(target.speechPage,'results');assert.match(target.description,/thiết bị đã lưu/);
 }
 for(const type of ['USER_CREATED','USER_STATUS_CHANGED','USER_ROLE_CHANGED','PASSWORD_CHANGED'])assert.equal(notificationDestination(type).page,null);
 for(const type of ['UNKNOWN','https://invalid.test','__proto__',undefined])assert.equal(notificationDestination(type).page,'history');
 const first=notificationDestination('DATA_UPDATED');first.page='invalid';assert.equal(notificationDestination('DATA_UPDATED').page,'detail');
});

test('Opening a notification marks exactly that item after successful navigation',async()=>{
 const item={id:7,type:'REPORT_APPROVED',read:false},calls=[],feed={items:[],unreadCount:2};
 const result=await openNotification(item,{navigate:async(value,target)=>{calls.push(['open',value.id,target.page]);return true;},markRead:async id=>{calls.push(['read',id]);return feed;}});
 assert.deepEqual(calls,[['open',7,'report'],['read',7]]);assert.deepEqual(result,{opened:true,feed});
});

test('Blocked or failed navigation never marks the event read',async()=>{
 const item={id:5,type:'DEVICE_RESULT_SAVED',read:false};let read=0;
 assert.deepEqual(await openNotification(item,{navigate:async()=>false,markRead:async()=>read++}),{opened:false});
 await assert.rejects(openNotification(item,{navigate:async()=>{throw Error('Synthetic navigation failure');},markRead:async()=>read++}));
 assert.equal(read,0);
});

test('Read receipt failure preserves successful navigation and a read item needs no receipt',async()=>{
 const item={id:9,type:'WORKSPACE_UPDATED',read:false};let opened=0,reads=0;
 const handlers={navigate:async()=>{opened++;return true;},markRead:async()=>{reads++;throw Error('Synthetic receipt failure');}};
 assert.deepEqual(await openNotification(item,handlers),{opened:true,readError:true});
 assert.deepEqual(await openNotification({...item,read:true},handlers),{opened:true});
 assert.equal(opened,2);assert.equal(reads,1);
});

test('An account change while opening never records the previous account event as read',async()=>{
 let current=true,reads=0,opens=0;
 const item={id:7,type:'REPORT_APPROVED',read:false};
 const handlers={isCurrent:()=>current,navigate:async()=>{opens++;current=false;return true;},markRead:async()=>reads++};
 assert.deepEqual(await openNotification(item,handlers),{opened:false});
 assert.equal(reads,0);assert.equal(opens,1);
 assert.deepEqual(await openNotification(item,handlers),{opened:false});assert.equal(opens,1);
});
