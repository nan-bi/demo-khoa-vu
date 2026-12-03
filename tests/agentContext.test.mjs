import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {handleContextEvent} from '../scripts/agents/context-guard.mjs';

const automatic={hook_event_name:'PreCompact',trigger:'auto',session_id:'synthetic-session',turn_id:'synthetic-turn'};
function fixture(t){
 const root=mkdtempSync(path.join(tmpdir(),'vinmec-context-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 return root;
}

test('automatic compaction pauses and preserves the current handoff without copying payload data',t=>{
 const root=fixture(t),file=path.join(root,'AI_HANDOFF.md');
 writeFileSync(file,'# Current task\nExisting synthetic progress.\n');
 const result=handleContextEvent({...automatic,prompt:'SYNTHETIC_PRIVATE_TEXT'},{root,now:new Date('2026-12-03T18:00:00Z')});
 assert.equal(result.continue,false);
 const content=readFileSync(file,'utf8');
 assert.ok(content.startsWith('# Current task\nExisting synthetic progress.\n'));
 assert.ok(content.includes('4/12/2026'));
 assert.ok(content.includes('chưa xác định'));
 assert.ok(!content.includes('SYNTHETIC_PRIVATE_TEXT'));
 assert.ok(!content.includes(automatic.session_id));
});

test('repeated automatic events write one checkpoint per turn',t=>{
 const root=fixture(t);
 handleContextEvent(automatic,{root});
 handleContextEvent(automatic,{root});
 assert.equal(readFileSync(path.join(root,'AI_HANDOFF.md'),'utf8').match(/## Điểm dừng context:/g).length,1);
 handleContextEvent({...automatic,turn_id:'next-synthetic-turn'},{root});
 assert.equal(readFileSync(path.join(root,'AI_HANDOFF.md'),'utf8').match(/## Điểm dừng context:/g).length,2);
});

test('manual compaction is allowed without changing handoff',t=>{
 const root=fixture(t);
 assert.deepEqual(handleContextEvent({...automatic,trigger:'manual'},{root}),{});
 assert.equal(existsSync(path.join(root,'AI_HANDOFF.md')),false);
});

test('unknown events do not guess context usage or block unrelated work',t=>{
 const root=fixture(t);
 assert.deepEqual(handleContextEvent({hook_event_name:'Stop'},{root}),{});
 const result=handleContextEvent({hook_event_name:'PreCompact'},{root});
 assert.equal(result.continue,undefined);
 assert.ok(result.systemMessage.includes('Chưa xác định'));
 assert.equal(existsSync(path.join(root,'AI_HANDOFF.md')),false);
});

test('automatic compaction still pauses when handoff cannot be written',t=>{
 const root=fixture(t);
 const result=handleContextEvent(automatic,{root:path.join(root,'missing')});
 assert.equal(result.continue,false);
 assert.ok(result.systemMessage.includes('thất bại'));
});

test('missing run identity is reported without inventing a checkpoint',t=>{
 const root=fixture(t);
 const result=handleContextEvent({hook_event_name:'PreCompact',trigger:'auto'},{root});
 assert.equal(result.continue,false);
 assert.equal(existsSync(path.join(root,'AI_HANDOFF.md')),false);
});

test('command protocol returns valid hook JSON and handles malformed input',()=>{
 const script=fileURLToPath(new URL('../scripts/agents/context-guard.mjs',import.meta.url));
 const manual=spawnSync(process.execPath,[script],{input:JSON.stringify({...automatic,trigger:'manual'}),encoding:'utf8'});
 assert.equal(manual.status,0);
 assert.deepEqual(JSON.parse(manual.stdout),{});
 const malformed=spawnSync(process.execPath,[script],{input:'synthetic-invalid-json',encoding:'utf8'});
 assert.equal(malformed.status,1);
 assert.equal(malformed.stdout,'');
 assert.ok(!malformed.stderr.includes('synthetic-invalid-json'));
});
