import {LEGACY_IDENTIFIERS,readCompatibleStorage} from '../../../../shared/config/legacyCompatibility.mjs';
import {useState} from 'react';
import {DEFAULT_OPS} from '../domain/standardGiaoBanModel.mjs';
import {queueDeviceNotification} from '../../backend/deviceNotifications.mjs';
const KEY='CLINIC_BRIEFING_OPS_V1';
export default function useGiaoBanOps(){
 const [ops,setOps]=useState(()=>{
  try{
   const saved=JSON.parse(readCompatibleStorage(localStorage,KEY,LEGACY_IDENTIFIERS.operationsKey));
   if(!saved||typeof saved!=='object'||Array.isArray(saved))return DEFAULT_OPS;
   const {followUpPatients:_dropPhi,...nonPhi}=saved;
   return {...DEFAULT_OPS,...nonPhi,followUpPatients:DEFAULT_OPS.followUpPatients};
  }catch{return DEFAULT_OPS;}
 });
 const updateOps=patch=>setOps(prev=>{
  const next={...prev,...patch};
  try{
   const {followUpPatients:_dropPhi,...nonPhi}=next;
   const {followUpPatients:_previousPhi,...previousNonPhi}=prev;
   const serialized=JSON.stringify(nonPhi);
   localStorage.setItem(KEY,serialized);
   if(JSON.stringify(previousNonPhi)!==serialized)queueDeviceNotification('DEVICE_BRIEFING_UPDATED',undefined,1500);
  }catch{}
  return next;
 });
 return [ops,updateOps];
}
