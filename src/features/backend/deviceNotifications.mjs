import {backendIdentity,request} from './client.mjs';

const PREFIX='CLINIC_NOTIFICATION_OUTBOX_V1_';
const types=new Set(['DEVICE_RESULT_SAVED','DEVICE_RESULT_REVIEWED','DEVICE_BRIEFING_UPDATED']);
let pending=null,timer=null;
const memory=new Map(),failed=new Set(),listeners=new Set();
const key=(userId,eventId='')=>PREFIX+userId+'_'+eventId;
const read=userId=>{
 let stored=[];
 try{stored=Array.from({length:localStorage.length},(_,index)=>localStorage.key(index)).filter(name=>name?.startsWith(key(userId))).map(name=>JSON.parse(localStorage.getItem(name))).filter(item=>item&&types.has(item.type)&&typeof item.eventId==='string'&&Number.isFinite(item.readyAt));}catch{}
 return [...new Map([...stored,...[...memory].filter(([name])=>name.startsWith(key(userId))).map(([,item])=>item)].map(item=>[item.eventId,item])).values()];
};
const notify=()=>{for(const listener of listeners)listener();};
const write=(userId,item)=>{
 try{localStorage.setItem(key(userId,item.eventId),JSON.stringify(item));memory.delete(key(userId,item.eventId));}
 catch{memory.set(key(userId,item.eventId),item);failed.add(userId);}
 notify();
};
const sameIdentity=(first,second)=>first&&second&&first.userId===second.userId&&first.generation===second.generation;
export const subscribeDeviceNotifications=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
export function deviceNotificationStatus(){const identity=backendIdentity();return identity?{pending:read(identity.userId).length,error:failed.has(identity.userId)}:{pending:0,error:false};}

export function flushDeviceNotifications(){
 if(pending)return pending;
 const identity=backendIdentity();if(!identity)return Promise.resolve();
 pending=(async()=>{
  try{
   for(const item of read(identity.userId)){
    if(item.readyAt>Date.now()||!sameIdentity(identity,backendIdentity()))continue;
    await request('/api/notifications/events',{method:'POST',body:JSON.stringify({eventId:item.eventId,type:item.type})});
    memory.delete(key(identity.userId,item.eventId));
    try{localStorage.removeItem(key(identity.userId,item.eventId));}catch{}
   }
   if(read(identity.userId).length===0)failed.delete(identity.userId);
  }catch{failed.add(identity.userId);}
 })().finally(()=>{pending=null;notify();});
 return pending;
}

export function queueDeviceNotification(type,identity=backendIdentity(),debounceMs=0){
 if(!identity||!Number.isSafeInteger(identity.userId)||!types.has(type))return;
 try{
  const now=Date.now(),previous=debounceMs?read(identity.userId).find(item=>item.type===type&&item.readyAt>now):null;
  write(identity.userId,{eventId:previous?.eventId||crypto.randomUUID(),type,readyAt:now+debounceMs});
  if(!sameIdentity(identity,backendIdentity()))return;
  if(debounceMs){clearTimeout(timer);timer=setTimeout(flushDeviceNotifications,debounceMs);}
  else void flushDeviceNotifications();
 }catch{}
}

export async function saveWithDeviceNotification(type,save){
 const identity=backendIdentity(),value=await save();
 queueDeviceNotification(type,identity);
 return value;
}
