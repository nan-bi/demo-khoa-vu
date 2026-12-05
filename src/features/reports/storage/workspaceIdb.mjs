import {LEGACY_IDENTIFIERS} from '../../../../shared/config/legacyCompatibility.mjs';

const DB_NAME='clinic-workspace-db',STORE='workspaces',KEY='clinic-demo-v1';
function openDb(factory,name,create){
 if(!factory)return Promise.resolve(null);
 return new Promise((resolve,reject)=>{
  const req=factory.open(name,1);
  let blocked=false;
  req.onblocked=()=>{blocked=true;reject(Error('Kho dữ liệu đang bị chặn; đóng tab ứng dụng cũ rồi thử lại.'));};
  req.onupgradeneeded=()=>{
   if(!create){req.transaction.abort();return;}
   if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);
  };
  req.onsuccess=()=>{if(blocked){req.result.close();return;}req.result.onversionchange=()=>req.result.close();resolve(req.result);};
  req.onerror=()=>!create&&req.error?.name==='AbortError'?resolve(null):reject(req.error||Error('Không mở được IndexedDB kho dữ liệu.'));
 });
}
async function readFrom(factory,name,key,create){
 const db=await openDb(factory,name,create);if(!db)return null;
 if(!db.objectStoreNames.contains(STORE)){db.close();return null;}
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readonly'),req=tx.objectStore(STORE).get(key);
  tx.oncomplete=()=>{db.close();resolve(req.result??null);};
  tx.onabort=()=>{db.close();reject(tx.error||Error('Giao dịch đọc kho dữ liệu bị hủy.'));};
  req.onerror=()=>{db.close();reject(req.error||Error('Không đọc được kho dữ liệu từ IndexedDB.'));};
 });
}
export async function readWorkspaceIdb(factory=globalThis.indexedDB){
 return await readFrom(factory,DB_NAME,KEY,true)??await readFrom(factory,LEGACY_IDENTIFIERS.workspaceDatabase,LEGACY_IDENTIFIERS.reportKey,false);
}
export async function writeWorkspaceIdb(state,factory=globalThis.indexedDB){
 const db=await openDb(factory,DB_NAME,true);if(!db)return false;
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite');
  tx.objectStore(STORE).put(state,KEY);
  tx.oncomplete=()=>{db.close();resolve(true);};
  tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Không lưu được kho dữ liệu vào IndexedDB.'));};
 });
}
