import {readFile,realpath} from 'node:fs/promises';
import path from 'node:path';

const forbidden=()=>Object.assign(Error('Nguồn yêu cầu không hợp lệ.'),{status:403});
const loopback=new Set(['127.0.0.1','localhost','[::1]']);
const publicPages=new Set(['/index.html','/speech.html','/speech-training.html','/speech-sw.js']);
const assetExtensions=new Set(['.js','.css','.svg','.png','.jpg','.jpeg','.webp','.avif','.gif','.ico','.woff','.woff2','.ttf']);

export function requestGuard(publicOrigin){
 let configured;
 if(publicOrigin){
  const url=new URL(publicOrigin);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash||(!loopback.has(url.hostname)&&url.protocol!=='https:'))throw Error('CLINIC_ORIGIN phải là origin HTTPS hoặc HTTP loopback hợp lệ.');
  configured=url.origin;
 }
 return req=>{
  const host=req.headers.host;
  if(typeof host!=='string'||!host||host.length>256||/[\s\\/@?#\0]/u.test(host))throw forbidden();
  const origins=configured?[configured]:[...loopback].map(name=>new URL(`http://${name}:${req.socket.localPort}`).origin);
  const expectedOrigin=origins.find(origin=>new URL(origin).host===host.toLowerCase());
  if(!expectedOrigin)throw forbidden();
  const origin=req.headers.origin;
  if(origin!==undefined&&origin!==expectedOrigin)throw forbidden();
  if(!['GET','HEAD'].includes(req.method)&&!origin)throw forbidden();
  if(req.headers['sec-fetch-site']==='cross-site'&&(req.url.startsWith('/api/')||req.url.startsWith('/speech-api/')))throw forbidden();
 };
}

export async function readPublicAsset(root,route){
 const missing=()=>Object.assign(Error('Không có file công khai này.'),{status:404});
 let decoded;
 try{decoded=decodeURIComponent(route);}catch{throw Object.assign(Error('Đường dẫn không hợp lệ.'),{status:400});}
 if(decoded.includes('\0')||decoded.includes('\\'))throw missing();
 const pathname=decoded==='/'?'/index.html':decoded;
 if(pathname.split('/').some(part=>part.startsWith('.')))throw missing();
 if(!publicPages.has(pathname)&&!(pathname.startsWith('/assets/')&&assetExtensions.has(path.extname(pathname))))throw missing();
 try{
  const realRoot=await realpath(root),target=await realpath(path.resolve(root,'.'+pathname)),relative=path.relative(realRoot,target);
  if(relative.startsWith('..')||path.isAbsolute(relative))throw missing();
  return {data:await readFile(target),target};
 }catch(error){if(error.status)throw error;throw missing();}
}
