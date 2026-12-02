import test from 'node:test';
import assert from 'node:assert/strict';
import {checkDependencyBoundaries} from '../scripts/eval/check-dependencies.mjs';

test('architecture boundaries remain strictly one-way (src -> shared <- backend)',()=>{
 const report=checkDependencyBoundaries();
 assert.deepEqual(report.violations,[]);
 assert.equal(report.ok,true);
});
