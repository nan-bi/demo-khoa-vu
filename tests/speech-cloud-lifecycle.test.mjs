import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudVoiceSession} from '../src/features/speech/cloudVoice.mjs';

function harness(){
 const instances=[],texts=[],states=[],notices=[];
 class Recognition{
  constructor(){instances.push(this);}
  start(){this.onstart();}
  stop(){}
  abort(){this.onend?.();}
  result(text){const value=[{transcript:text}];value.isFinal=true;this.onresult({resultIndex:0,results:[value]});}
 }
 const session=createCloudVoiceSession({Recognition,onText:t=>texts.push(t),onInterim(){},onState:s=>states.push(s),onNotice:n=>notices.push(n)});
 return {session,instances,texts,states,notices};
}

test('cloud dictation stays pending until the last buffered sentence finishes',()=>{
 const h=harness();assert.equal(h.session.hasPending(),false);
 h.session.start();assert.equal(h.session.hasPending(),true);
 h.session.stop();assert.equal(h.session.hasPending(),true);
 h.instances[0].result('Không phát hiện bất thường.');h.instances[0].onend();
 assert.deepEqual(h.texts,['Không phát hiện bất thường.']);
 assert.equal(h.session.hasPending(),false);h.session.dispose();
});

test('late events from an ended cloud recognizer cannot interrupt its replacement',async()=>{
 const h=harness();h.session.start();const old=h.instances[0];old.onend();
 await new Promise(resolve=>setTimeout(resolve,420));
 assert.equal(h.instances.length,2);const notices=h.notices.length;
 old.onend();old.onerror({error:'network'});old.onstart();
 assert.equal(h.notices.length,notices);assert.equal(h.states.at(-1),'listening');
 h.instances[1].result('Tiếp tục lời đọc tiếng Việt.');
 assert.deepEqual(h.texts,['Tiếp tục lời đọc tiếng Việt.']);
 h.session.dispose();assert.equal(h.session.hasPending(),false);
});

test('stopping a cloud reconnect clears pending work and cancels the next recognizer',async()=>{
 const h=harness();h.session.start();h.instances[0].onend();
 assert.equal(h.session.hasPending(),true);h.session.stop();
 assert.equal(h.session.hasPending(),false);
 await new Promise(resolve=>setTimeout(resolve,420));
 assert.equal(h.instances.length,1);h.session.dispose();
});
