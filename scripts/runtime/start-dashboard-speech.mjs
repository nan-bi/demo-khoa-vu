import {speechReady} from './speech-profile.mjs';
import {createServer} from 'node:net';
import {existsSync} from 'node:fs';
import {createBackend} from '../../backend/server.mjs';
const root=new URL('../../',import.meta.url);
const hasLocalStt=process.env.DISABLE_LOCAL_AI!=='1'&&existsSync(new URL('.speech-venv/Scripts/python.exe',root))&&existsSync(speechReady);
const ports=hasLocalStt?[4173,4180,4181]:[4173,4180];
for(const port of ports)await new Promise((resolve,reject)=>{const probe=createServer();probe.once('error',()=>reject(Error('Cong '+port+' dang duoc su dung. Dong cua so chay cu truoc.')));probe.listen(port,'127.0.0.1',()=>probe.close(resolve));});
const app=await createBackend();
app.server.on('error',e=>{console.error(e.message);process.exit(1);});
await new Promise(resolve=>app.server.listen(4180,'127.0.0.1',resolve));
console.log('Dashboard + OCR Local: http://127.0.0.1:4180/');
process.once('exit',()=>app.db.close());
if(hasLocalStt){
 await import('./start-speech.mjs');
}else{
 console.log('Che do nhe cho may van phong (khong load model AI local): dung Cloud Voice-Only tren trinh duyet.');
 await import('./serve-dist.mjs');
}
