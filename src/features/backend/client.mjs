import {LEGACY_IDENTIFIERS} from '../../../shared/config/legacyCompatibility.mjs';
let enabled=false,session=null,cache=null,reviews=null,sessionGeneration=0;
const changeListeners=new Set();
export const subscribeBackendChanges=listener=>{changeListeners.add(listener);return()=>changeListeners.delete(listener);};
const expiredSession=()=>Object.assign(Error('Phiên đăng nhập đã thay đổi hoặc hết hạn. Vui lòng đăng nhập lại.'),{status:401});
function clearSession(){sessionGeneration++;session=null;cache=null;reviews=null;}
function requireGeneration(generation){if(generation!==sessionGeneration)throw expiredSession();}
export const isBackend=()=>enabled;
export const backendUser=()=>session?.user||null;
export const backendIdentity=()=>session?{userId:session.user.id,generation:sessionGeneration}:null;
export const csrfHeaders=()=>session?{'X-CSRF-Token':session.csrf}:{};
export const backendRole=()=>({admin:'Nhập / đối soát',editor:'Nhập / đối soát',reviewer:'Người duyệt',viewer:'Chỉ xem'})[session?.user?.role]||'Chỉ xem';
export const backendState=()=>cache?structuredClone(cache):null;
export const backendReviews=()=>reviews?structuredClone(reviews):{version:1,revision:0,items:{}};
export async function request(path,options={}){
 const generation=sessionGeneration;
 const response=await fetch(path,{...options,credentials:'same-origin',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(session?{'X-CSRF-Token':session.csrf}:{}),...options.headers}});
 const data=await response.json().catch(()=>null);requireGeneration(generation);
 if(!response.ok){if(response.status===401)clearSession();throw Object.assign(Error(data?.error||`HTTP ${response.status}`),{status:response.status});}
 if(data==null)throw Error('Máy chủ trả dữ liệu không hợp lệ.');
 const changed=(options.method==='PUT'&&['/api/workspace','/api/reviews'].includes(path))||(options.method==='POST'&&path==='/api/notifications/events')||(['POST','PATCH'].includes(options.method)&&/^\/api\/admin\/users(?:\/\d+(?:\/reset-password)?)?$/.test(path));
 if(changed)for(const listener of changeListeners){try{Promise.resolve(listener()).catch(()=>{});}catch{}}
 return data;
}
export async function detectBackend(){
 const response=await fetch('/api/health',{cache:'no-store'});if(response.status===404)return null;if(!response.ok)throw Error('Máy chủ chưa sẵn sàng. Vui lòng tải lại.');if(!(response.headers.get('content-type')||'').includes('application/json'))return null;const data=await response.json();if(!['clinic-internal-backend',LEGACY_IDENTIFIERS.backendService].includes(data.service))throw Error('Không xác định được chế độ dữ liệu.');enabled=true;return data;
}
async function initializeSession(path,options){
 clearSession();const generation=sessionGeneration;
 try{
  const nextSession=await request(path,options);
  const [workspace,nextReviews]=await Promise.all([request('/api/workspace'),request('/api/reviews')]);
  requireGeneration(generation);session=nextSession;cache=workspace;reviews=nextReviews;return session;
 }catch(error){if(generation===sessionGeneration)clearSession();throw error;}
}
export async function restoreSession(){return initializeSession('/api/auth/session');}
export async function login(username,password){return initializeSession('/api/auth/login',{method:'POST',body:JSON.stringify({username,password})});}
export async function logout(){await request('/api/auth/logout',{method:'POST',body:'{}'});clearSession();location.reload();}
export async function loadWorkspace(){const generation=sessionGeneration,next=await request('/api/workspace');requireGeneration(generation);if(!cache||next.revision>=cache.revision)cache=next;return structuredClone(cache);}
export async function loadReviews(){const generation=sessionGeneration,next=await request('/api/reviews');requireGeneration(generation);if(!reviews||next.revision>=reviews.revision)reviews=next;return backendReviews();}
export async function saveBackendReview(expectedRevision,key,value){const generation=sessionGeneration,next=await request('/api/reviews',{method:'PUT',body:JSON.stringify({expectedRevision,key,value})});requireGeneration(generation);reviews=next;return backendReviews();}
export async function saveWorkspace(expectedRevision,mutate,operation){
 const generation=sessionGeneration;
 const current=await loadWorkspace();if(current.revision!==expectedRevision)throw Error('Dữ liệu đã thay đổi ở phiên khác. Tải lại trước khi lưu.');
 const next=await mutate(structuredClone(current));
 requireGeneration(generation);
 const saved=await request('/api/workspace',{method:'PUT',body:JSON.stringify({expectedRevision,state:next,operation})});requireGeneration(generation);cache=saved;return structuredClone(cache);
}
