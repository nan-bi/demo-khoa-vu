import test from 'node:test';
import assert from 'node:assert/strict';
import {retireSpeechShell} from '../src/features/backend/retireSpeechShell.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('security upgrade retires only speech shell workers and caches without touching stored records',async()=>{
 const origin='http://127.0.0.1:4180',unregistered=[],deleted=[];
 const registrations=[
  {active:{scriptURL:origin+'/speech-sw.js'},unregister:async()=>unregistered.push('speech')},
  {waiting:{scriptURL:origin+'/speech-sw.js'},unregister:async()=>unregistered.push('waiting-speech')},
  {active:{scriptURL:origin+'/other-worker.js'},unregister:async()=>unregistered.push('other')}
 ];
 await retireSpeechShell({origin,serviceWorker:{getRegistrations:async()=>registrations},cacheStorage:{keys:async()=>['vu-voice-shell-old','vu-voice-shell-current','other-cache'],delete:async name=>deleted.push(name)}});
 assert.deepEqual(unregistered,['speech','waiting-speech']);
 assert.deepEqual(deleted,['vu-voice-shell-old','vu-voice-shell-current']);
});

test('failed legacy cache cleanup blocks initialization without exposing the underlying error',async()=>{
 await assert.rejects(()=>retireSpeechShell({serviceWorker:null,cacheStorage:{keys:async()=>{throw Error('SYNTHETIC_PRIVATE');}}}),error=>error.message.includes('Đóng tab cũ')&&!error.message.includes('SYNTHETIC_PRIVATE'));
});

test('browsers without cache or service worker APIs can still initialize the login gate',async()=>{
 await assert.doesNotReject(()=>retireSpeechShell({serviceWorker:null,cacheStorage:null}));
});

test('legacy worker updates clear only obsolete shell caches and unregister without caching requests',async()=>{
 const listeners={},deleted=[];let skipped=false,claimed=false,unregistered=false,pending;
 const self={addEventListener:(event,handler)=>{listeners[event]=handler;},skipWaiting:async()=>{skipped=true;},clients:{claim:async()=>{claimed=true;}},registration:{unregister:async()=>{unregistered=true;}}};
 const caches={keys:async()=>['vu-voice-shell-old','other-cache'],delete:async name=>{deleted.push(name);}};
 vm.runInNewContext(readFileSync(new URL('../public/speech-sw.js',import.meta.url),'utf8'),{self,caches});
 listeners.install({waitUntil:value=>{pending=value;}});await pending;
 listeners.activate({waitUntil:value=>{pending=value;}});await pending;
 assert.equal(skipped,true);assert.equal(claimed,true);assert.equal(unregistered,true);
 assert.deepEqual(deleted,['vu-voice-shell-old']);assert.equal(listeners.fetch,undefined);
});
