import http from 'node:http';
import {stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {requestGuard,readPublicAsset} from '../../backend/http-security.mjs';

const root=fileURLToPath(new URL('../../dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon'};
const CSP=["default-src 'self'","script-src 'self'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self' data:","connect-src 'self'","media-src 'self' blob:","object-src 'none'","base-uri 'none'","form-action 'self'","frame-ancestors 'none'"].join('; ');

export function createPreviewServer({dist=root}={}){
 const guard=requestGuard();
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',CSP);
  res.setHeader('Permissions-Policy','camera=(), geolocation=(), payment=(), usb=(), microphone=()');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Opener-Policy','same-origin');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  try{
   guard(req);
   const route=new URL(req.url,'http://localhost').pathname;
   if(route.startsWith('/api/')||route.startsWith('/speech-api/')||route.startsWith('/speech-test/')){
    res.writeHead(403,{'Content-Type':'text/plain; charset=utf-8'}).end('Dùng máy chủ nội bộ cổng 4180 và đăng nhập để truy cập dữ liệu.');return;
   }
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'}).end();return;}
   const {data,target}=await readPublicAsset(dist,route);
   res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);
  }catch(error){res.writeHead(error.status||500,{'Content-Type':'text/plain; charset=utf-8'}).end('File unavailable');}
 });
 server.requestTimeout=30000;server.headersTimeout=10000;
 return server;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(Number(process.versions.node.split('.')[0])<22){console.error('Please install Node.js 22 or later.');process.exit(1);}
 try{await stat(path.join(root,'index.html'));}catch{console.error('Missing dist/index.html. Run npm ci and npm run build first.');process.exit(1);}
 const server=createPreviewServer();
 server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Port 4173 is already in use.':'Preview server failed.');process.exitCode=1;});
 server.listen(4173,'127.0.0.1',()=>console.log('Static preview: http://127.0.0.1:4173/\nUse authenticated dashboard on port 4180 for data and local speech.'));
}
