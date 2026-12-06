import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechFetch} from '../scripts/eval/speech-http.mjs';

test('speech evaluation sends session credentials only to the local proxy and forbids redirects',async()=>{
 const calls=[];
 const speechFetch=createSpeechFetch({origin:'http://127.0.0.1:4180',cookie:'clinic_session=synthetic',csrf:'synthetic-csrf',fetcher:async(...args)=>{calls.push(args);return Response.json({ready:true});}});
 await speechFetch('/speech-api/transcribe',{method:'POST',headers:{'Content-Type':'audio/wav'},body:new Uint8Array(45),redirect:'follow'});
 assert.equal(calls[0][0],'http://127.0.0.1:4180/speech-api/transcribe');
 assert.equal(calls[0][1].redirect,'error');assert.equal(calls[0][1].headers.Origin,'http://127.0.0.1:4180');assert.equal(calls[0][1].headers['X-CSRF-Token'],'synthetic-csrf');
 for(const route of ['https://outside.invalid/speech-api/transcribe','http://127.0.0.1:4181/speech-api/transcribe','/api/workspace'])assert.throws(()=>speechFetch(route));
 assert.equal(calls.length,1);
});

test('speech evaluation fails closed without credentials or with a nonlocal origin',()=>{
 assert.throws(()=>createSpeechFetch({cookie:'',csrf:''}),/CLINIC_EVAL_COOKIE/u);
 assert.throws(()=>createSpeechFetch({origin:'https://outside.invalid',cookie:'synthetic',csrf:'synthetic'}),/loopback/u);
});
