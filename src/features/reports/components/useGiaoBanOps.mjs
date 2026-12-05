import {useState} from 'react';
import {DEFAULT_OPS} from '../domain/standardGiaoBanModel.mjs';
const KEY='VINMEC_KHOAVU_GIAOBAN_OPS_V1';
export default function useGiaoBanOps(){
 const [ops,setOps]=useState(()=>{
  try{
   const saved=JSON.parse(localStorage.getItem(KEY));
   if(!saved||typeof saved!=='object'||Array.isArray(saved))return DEFAULT_OPS;
   const {followUpPatients:_dropPhi,...nonPhi}=saved;
   return {...DEFAULT_OPS,...nonPhi,followUpPatients:DEFAULT_OPS.followUpPatients};
  }catch{return DEFAULT_OPS;}
 });
 const updateOps=patch=>setOps(prev=>{
  const next={...prev,...patch};
  try{
   const {followUpPatients:_dropPhi,...nonPhi}=next;
   localStorage.setItem(KEY,JSON.stringify(nonPhi));
  }catch{}
  return next;
 });
 return [ops,updateOps];
}
