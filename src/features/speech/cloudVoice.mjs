// Standalone Cloud Voice-Only module (STT & TTS) for low-spec hospital PCs.
// Security invariant: ONLY voice audio or PHI-redacted clinical text may be sent;
// patient identifiers (PID, name, visit, order, DOB, phone) are strictly blocked.

import {createDictation} from './dictation.mjs';

export const FORBIDDEN_PHI_KEYS=new Set([
 'pid','patient_id','patientid','visit','visit_id','visitid',
 'order','order_id','orderid','his_order_id','name','patient_name',
 'dob','patient_dob','age','patient_age','phone','address','cccd','bhyt','patient'
]);

export function assertVoiceOnlyPayload(payload){
 if(!payload||typeof payload!=='object'||Array.isArray(payload)){
  throw Error('Payload Cloud Voice không hợp lệ.');
 }
 const stack=[payload];
 while(stack.length){
  const cur=stack.pop();
  if(!cur||typeof cur!=='object')continue;
  for(const key of Object.keys(cur)){
   if(FORBIDDEN_PHI_KEYS.has(key.toLowerCase())){
    throw Error(`Chặn gửi Cloud Voice: phát hiện trường định danh bệnh nhân (${key}). Chỉ cho phép gửi dữ liệu giọng nói.`);
   }
   const val=cur[key];
   if(val&&typeof val==='object'&&!(val instanceof Blob)&&!(val instanceof ArrayBuffer)&&!ArrayBuffer.isView(val)){
    stack.push(val);
   }
  }
 }
 return true;
}

export function redactPhiForCloudTts(text='',patient={}){
 let clean=String(text||'');
 if(patient&&typeof patient==='object'){
  for(const k of ['name','pid','visit','order']){
   const raw=String(patient[k]||'').trim();
   if(raw.length>=3){
    const escaped=raw.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    clean=clean.replace(new RegExp(escaped,'gi'),'[ẩn định danh]');
   }
  }
 }
 // Strip explicit PID / phone / 8-12 digit identifier patterns
 clean=clean.replace(/\b(?:PID|Mã\s*BN|Mã\s*lượt)\s*[:#-]?\s*[A-Za-z0-9._-]+/gi,'[ẩn mã]');
 clean=clean.replace(/\b\d{8,12}\b/g,'[ẩn mã số]');
 return clean.trim();
}

export function speakCloudTts({text,patient={},lang='vi-VN',rate=1.0,synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance}={}){
 const safeText=redactPhiForCloudTts(text,patient);
 if(!safeText)throw Error('Chưa có nội dung chuyên môn để đọc TTS.');
 const payload={text:safeText,lang,rate};
 assertVoiceOnlyPayload(payload);
 if(!synth||!Utterance)throw Error('Trình duyệt hiện tại chưa hỗ trợ Cloud TTS (speechSynthesis).');
 synth.cancel();
 const utter=new Utterance(safeText);
 utter.lang=lang;
 utter.rate=rate;
 const voices=synth.getVoices?.()||[];
 const viVoice=voices.find(v=>String(v.lang||'').toLowerCase().startsWith('vi'));
 if(viVoice)utter.voice=viVoice;
 synth.speak(utter);
 return {spokenText:safeText,voice:viVoice?.name||'default-vi-VN'};
}

export function stopCloudTts(synth=globalThis.speechSynthesis){
 synth?.cancel?.();
}

export function createCloudVoiceSession({onText,onInterim,onState,onNotice,Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition}={}){
 if(!Recognition){
  return null;
 }
 const inner=createDictation({
  Recognition,
  onText,
  onInterim,
  onState,
  onNotice
 });
 return {
  mode:'cloud-voice-only',
  start:()=>inner.start(),
  stop:()=>inner.stop(),
  dispose:()=>inner.dispose(),
  hasPending:()=>inner.hasPending()
 };
}
