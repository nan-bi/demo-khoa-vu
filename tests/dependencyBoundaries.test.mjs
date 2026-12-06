import test from 'node:test';
import assert from 'node:assert/strict';
import {checkDependencyBoundaries} from '../scripts/eval/check-dependencies.mjs';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test('architecture boundaries remain strictly one-way (src -> shared <- backend)',()=>{
 const report=checkDependencyBoundaries();
 assert.deepEqual(report.violations,[]);
 assert.equal(report.ok,true);
});

test('dependency checks reject reintroduction of remote browser speech APIs',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'clinic-policy-'));
 try{
  await mkdir(path.join(root,'src'));
  for(const api of ['SpeechRecognition','webkitSpeechRecognition','speechSynthesis','SpeechSynthesisUtterance']){
   await writeFile(path.join(root,'src','voice.mjs'),'export const voice=globalThis.'+api+';');
   const result=checkDependencyBoundaries(root);
   assert.equal(result.ok,false,api);assert.ok(result.violations.some(value=>value.includes('remote browser speech')));
  }
 }finally{await rm(root,{recursive:true,force:true});}
});
