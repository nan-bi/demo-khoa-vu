import {runtimeEnvironment} from '../shared/config/legacyCompatibility.mjs';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {REVENUE_FIELDS,SERVICE_KINDS,validateRates,revenueCalculation} from '../shared/domain/calculationPayload.mjs';
const script=fileURLToPath(new URL('./python/data_engine.py',import.meta.url));
const bundled=fileURLToPath(new URL('../.speech-venv/Scripts/python.exe',import.meta.url));
const fail=(status,message)=>Object.assign(Error(message),{status});
let running=0;
const queue=[];
const MAX_CONCURRENT=4;
const MAX_QUEUE=24;
export const PUBLIC_TASKS=new Set(['calculation-breakdown','dept-current-overview','doctor-breakdown','department-revenue','finance-review','finance-routes','service-suggestions','identity-review','price-memory','overview','calculation-view','calculation-status','revenue','calculation','config','scope','aggregate','breast-aggregate','validate','edit','apply-edit','ingest','ocr-table','prepare-import','evaluate-quality','template-model','template-workbook','meeting-model','meeting-presentation','snapshot']);
export const revenueFields=REVENUE_FIELDS;
function safeEnv(){
 const allowed=['PATH','PATHEXT','SYSTEMROOT','TEMP','TMP','COMSPEC','USERPROFILE','WINDIR','APPDATA','LOCALAPPDATA'];
 const safe={};for(const k of allowed)if(process.env[k]!==undefined)safe[k]=process.env[k];
 return {...safe,PYTHONIOENCODING:'utf-8',PYTHONDONTWRITEBYTECODE:'1',PYTHONUNBUFFERED:'1'};
}
export function calculationInput(rows,config={}){
 if(!Array.isArray(rows)||rows.length>100000||!config||typeof config!=='object'||Array.isArray(config))throw fail(400,'Cấu trúc phép tính không hợp lệ hoặc vượt 100.000 dòng.');
 for(const key of ['rates','serviceKinds','packageTypes'])if(config[key]!=null&&(typeof config[key]!=='object'||Array.isArray(config[key])))throw fail(400,'Cấu hình phép tính không hợp lệ.');
 try{validateRates(config.rates);}catch(e){throw fail(400,e.message);}
 if(Object.values(config.serviceKinds||{}).some(k=>!Object.hasOwn(SERVICE_KINDS,k))||Object.values(config.packageTypes||{}).some(k=>!['SKTQ','SLUT1','SLUT2','OTHER','UNKNOWN'].includes(k)))throw fail(400,'Phân loại gói hoặc dịch vụ không hợp lệ.');
 const clean=rows.map(row=>{
  if(!row||typeof row!=='object'||typeof row.service_code!=='string'||typeof row.service_name!=='string')throw fail(400,'Dòng dịch vụ thiếu mã hoặc tên.');
  return Object.fromEntries(revenueFields.map(key=>[key,row[key]??null]));
 });
 return {rows:clean,config:Object.fromEntries(['rates','serviceKinds','packageTypes'].filter(k=>config[k]!=null).map(k=>[k,config[k]]))};
}
export function runPythonData(action,payload,{python=runtimeEnvironment('PYTHON')||(existsSync(bundled)?bundled:'python'),timeout=120000,maxBodyBytes=256*1024*1024,maxOutputBytes=256*1024*1024}={}){
 if(!payload||typeof payload!=='object'||Array.isArray(payload))return Promise.reject(fail(400,'Cấu trúc tác vụ không hợp lệ.'));
 for(const rows of [payload.rows,payload.state?.rows,payload.current?.rows,payload.loaded?.rows])if(rows!=null&&(!Array.isArray(rows)||rows.length>100000))return Promise.reject(fail(400,'Tối đa 100.000 dòng mỗi tác vụ.'));
 const body=JSON.stringify({action,payload});if(Buffer.byteLength(body)>maxBodyBytes)return Promise.reject(fail(413,'Tác vụ Python vượt giới hạn dung lượng.'));
 if(running>=MAX_CONCURRENT&&queue.length>=MAX_QUEUE)return Promise.reject(fail(429,'Đang xử lý dữ liệu Python. Thử lại sau.'));
 const execTask=()=>new Promise((resolve,reject)=>{
  running++;
  const started=performance.now(),child=spawn(python,['-I',script],{stdio:['pipe','pipe','pipe'],windowsHide:true,env:safeEnv()});
  const chunks=[];let size=0,done=false;
  const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);running--;const next=queue.shift();if(next)next();if(error){child.kill();reject(error);}else resolve({...value,totalMs:Math.round((performance.now()-started)*1000)/1000});};
  const timer=setTimeout(()=>finish(fail(503,'Python xử lý quá thời gian; dữ liệu chưa được lưu.')),timeout);
  child.on('error',()=>finish(fail(503,'Chưa mở được Python. Chạy CAI-DAT-DU-LIEU-PYTHON.cmd hoặc đặt CLINIC_PYTHON.')));
  child.stdin.on('error',()=>finish(fail(503,'Chưa gửi được dữ liệu đến Python.')));
  child.stdout.on('data',chunk=>{size+=chunk.length;if(size>maxOutputBytes)finish(fail(413,'Kết quả Python vượt giới hạn.'));else chunks.push(chunk);});
  child.stderr.resume();
  child.on('close',code=>{if(done)return;if(code!==0)return finish(fail(503,'Tiến trình Python kết thúc không thành công.'));
   try{const result=JSON.parse(Buffer.concat(chunks));if(!result.ok)return finish(fail([400,403,409,413,429,500,503].includes(result.status)?result.status:500,result.error||'Tác vụ Python không thành công.'));finish(null,result);}catch{finish(fail(503,'Python trả kết quả không hợp lệ.'));}
  });
  child.stdin.end(body);
 });
 if(running<MAX_CONCURRENT)return execTask();
 return new Promise((resolve,reject)=>queue.push(()=>execTask().then(resolve,reject)));
}
export function runPythonRevenue(payload,options={}){
 return runPythonData('revenue',payload,{timeout:20000,maxBodyBytes:32*1024*1024,maxOutputBytes:24*1024*1024,...options});
}
export async function compareRevenue(rows,config,options){
 const payload=calculationInput(rows,config),start=performance.now();let javascript;
 try{javascript=revenueCalculation(payload.rows,payload.config);}catch(e){throw fail(400,e.message);}
 const javascriptMs=performance.now()-start,python=await runPythonRevenue(payload,options);
 return {match:isDeepStrictEqual(javascript,python.value),rows:payload.rows.length,javascript,python:python.value,
  timing:{javascriptMs,pythonComputeMs:python.computeMs,pythonTotalMs:python.totalMs},scope:'PRICE-QTY-1 · cùng dòng đã lọc, phân loại khoa giữ JavaScript'};
}
