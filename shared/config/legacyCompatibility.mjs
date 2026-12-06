export const LEGACY_IDENTIFIERS=Object.freeze({
 environmentPrefix:'VINMEC_',
 databaseFile:'vinmec.sqlite',
 sessionCookie:'vinmec_session',
 backendService:'vinmec-internal-backend',
 reportKey:'vinmec-demo-v1',
 reviewsKey:'vinmec-routing-reviews-v1',
 operationsKey:'VINMEC_KHOAVU_GIAOBAN_OPS_V1',
 workspaceDatabase:'vinmec-workspace-db',
 backupFormat:'vinmec-khoavu-backup-v1'
});
export const SESSION_COOKIE='clinic_session';
export const SESSION_COOKIES=[SESSION_COOKIE,LEGACY_IDENTIFIERS.sessionCookie];
export function runtimeEnvironment(name,environment=globalThis.process?.env||{}){
 return environment[`CLINIC_${name}`]||environment[LEGACY_IDENTIFIERS.environmentPrefix+name];
}
export function readCompatibleStorage(storage,key,legacyKey){
 return storage.getItem(key)??storage.getItem(legacyKey);
}
export function sessionToken(header=''){
 const cookies=String(header).split(';').map(value=>value.trim());
 for(const name of SESSION_COOKIES){
  const prefix=name+'=',cookie=cookies.find(value=>value.startsWith(prefix));
  if(cookie)return cookie.slice(prefix.length);
 }
 return undefined;
}
