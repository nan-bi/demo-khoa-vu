import test from 'node:test';
import assert from 'node:assert/strict';
import {leaveBlocked,openSpeechResults} from '../src/features/speech/navigationState.mjs';

test('audio, unsaved drafts or reviews and in-flight saves block navigation',()=>{
 assert.equal(leaveBlocked(),false);
 for(const key of ['audio','draft','saving','review','switching'])assert.equal(leaveBlocked({[key]:true}),true);
});

test('Opening speech results retains work when initially blocked or while results refresh',async()=>{
 let refreshed=0,shown=0;
 const handlers={refresh:async()=>{refreshed++;},show:()=>shown++};
 assert.equal(await openSpeechResults({...handlers,canLeave:()=>false}),false);
 assert.equal(refreshed,0);assert.equal(shown,0);
 let checks=0;
 assert.equal(await openSpeechResults({...handlers,canLeave:()=>++checks===1}),false);
 assert.equal(refreshed,1);assert.equal(shown,0);
 assert.equal(await openSpeechResults({...handlers,canLeave:()=>true}),true);
 assert.equal(refreshed,2);assert.equal(shown,1);
 await assert.rejects(openSpeechResults({...handlers,canLeave:()=>true,refresh:async()=>{throw Error('Synthetic storage failure');}}));
 assert.equal(shown,1);
});
