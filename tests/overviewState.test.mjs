import test from 'node:test';
import assert from 'node:assert/strict';
import {selectOverview,EMPTY_OVERVIEW} from '../src/features/reports/domain/overviewState.mjs';

test('A new reporting period never displays revenue from the previous period',()=>{
 const previous={key:'SYN-WEEK-1',value:{periodAgg:{gross:500,qty:5},stats:{qty:5}}};
 assert.equal(selectOverview(previous,'SYN-WEEK-1'),previous.value);
 assert.equal(selectOverview(previous,'SYN-WEEK-2'),EMPTY_OVERVIEW);
});

test('Changed source or pricing results remain empty until their matching response arrives',()=>{
 const oldKey=JSON.stringify({source:'SYN-A',rates:100});
 const nextKey=JSON.stringify({source:'SYN-B',rates:200});
 const response={key:oldKey,value:{liveRevenue:{knownRevenue:100}}};
 assert.equal(selectOverview(response,nextKey),EMPTY_OVERVIEW);
 assert.equal(selectOverview(null,nextKey),EMPTY_OVERVIEW);
 const latest={key:nextKey,value:{liveRevenue:{knownRevenue:200}}};
 assert.equal(selectOverview(latest,nextKey).liveRevenue.knownRevenue,200);
});
