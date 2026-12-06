import {speechReady} from './speech-profile.mjs';
import {runtimeEnvironment} from '../../shared/config/legacyCompatibility.mjs';
import {pythonEnvironment} from '../../shared/config/pythonEnvironment.mjs';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createBackend} from '../../backend/server.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const python=fileURLToPath(new URL('../../.speech-venv/Scripts/python.exe',import.meta.url));
const localSpeech=process.env.DISABLE_LOCAL_AI!=='1'&&existsSync(python)&&existsSync(speechReady);
const port=Number(runtimeEnvironment('PORT')??4180),host=runtimeEnvironment('HOST')||'127.0.0.1';
let app,child,stopping=false;

async function stop(code=0){
 if(stopping)return;stopping=true;
 child?.kill();delete process.env.VU_VOICE_KEY;
 if(app)await app.close();process.exitCode=code;
}
function speechStopped(){
 if(!process.env.VU_VOICE_KEY)return;
 delete process.env.VU_VOICE_KEY;
 if(!stopping)console.error('Local STT stopped. Manual transcription remains available.');
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{stop().catch(()=>{process.exitCode=1;});});

try{
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid port');
 delete process.env.VU_VOICE_KEY;
 if(localSpeech){
  await new Promise((resolve,reject)=>{
   const probe=createServer();probe.once('error',()=>reject(Error('Local STT port unavailable')));
   probe.listen(4181,'127.0.0.1',()=>probe.close(resolve));
  });
  process.env.VU_VOICE_KEY=randomBytes(32).toString('hex');
 }
 app=await createBackend({secureCookie:runtimeEnvironment('SECURE_COOKIE')==='1'});
 await new Promise((resolve,reject)=>{app.server.once('error',reject);app.server.listen(port,host,resolve);});
 app.server.on('error',()=>{stop(1).catch(()=>{process.exitCode=1;});});
 console.log('Dashboard ready: http://'+host+':'+app.server.address().port+'/');
 if(localSpeech){
  child=spawn(python,['scripts/runtime/speech-server.py'],{cwd:root,env:pythonEnvironment({VU_VOICE_KEY:process.env.VU_VOICE_KEY,...(process.env.VU_SPEECH_MODEL?{VU_SPEECH_MODEL:process.env.VU_SPEECH_MODEL}:{})}),stdio:['ignore','inherit','inherit'],windowsHide:true});
  child.once('error',speechStopped);child.once('exit',speechStopped);
 }else console.log('Local STT is unavailable. Enter the transcript manually; cloud speech is disabled.');
}catch{
 console.error('Dashboard startup failed. Check the configured ports and local runtime.');
 await stop(1);
}
