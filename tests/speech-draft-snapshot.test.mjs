import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,reducer} from '../src/features/speech/model.mjs';
import {hasDraftContent,draftSnapshot} from '../src/features/speech/results.mjs';

test('draft snapshots preserve identity, text, source and timestamps without mutable references',()=>{
 let state=blank();assert.equal(hasDraftContent(state),false);
 state=reducer(state,{type:'patient',key:'pid',value:'TEST-OFFLINE'});assert.equal(hasDraftContent(state),true);
 state=reducer(state,{type:'append',text:'Không ghi nhận hạch nách. 8 x 5 mm.'});
 const snapshot=draftSnapshot(state);assert.deepEqual(snapshot.history,[]);assert.deepEqual(snapshot.startedAt,state.startedAt);
 state.patient.pid='OTHER';state.events[0].text='OTHER';
 assert.equal(snapshot.patient.pid,'TEST-OFFLINE');assert.equal(snapshot.transcript,'Không ghi nhận hạch nách. 8 x 5 mm.');assert.notEqual(snapshot.events[0].text,'OTHER');
 const recovered=reducer(blank(),{type:'restore',state:snapshot});
 assert.equal(recovered.patient.pid,'TEST-OFFLINE');assert.equal(recovered.transcript,snapshot.transcript);assert.deepEqual(recovered.startedAt,snapshot.startedAt);
 assert.equal(hasDraftContent({...recovered,savedId:'DONE'}),false);
});
