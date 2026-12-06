export async function retireSpeechShell({serviceWorker=globalThis.navigator?.serviceWorker,cacheStorage=globalThis.caches,origin=globalThis.location?.origin}={}){
 try{
  if(serviceWorker?.getRegistrations&&origin){
   const workerUrl=new URL('/speech-sw.js',origin).href;
   for(const registration of await serviceWorker.getRegistrations()){
    if([registration.active,registration.waiting,registration.installing].some(worker=>worker?.scriptURL===workerUrl))await registration.unregister();
   }
  }
  if(cacheStorage)for(const name of await cacheStorage.keys())if(name.startsWith('vu-voice-shell-'))await cacheStorage.delete(name);
 }catch{throw Error('Chưa loại bỏ được bộ nhớ giao diện speech cũ. Đóng tab cũ và tải lại trước khi đăng nhập.');}
}
