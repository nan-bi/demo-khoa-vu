import test from 'node:test';
import assert from 'node:assert/strict';
import {pythonEnvironment} from '../shared/config/pythonEnvironment.mjs';

test('Python subprocesses receive only system settings and explicitly supplied runtime values',()=>{
 const environment=pythonEnvironment({VU_VOICE_KEY:'synthetic-session-key'},{PATH:'synthetic-path',SYSTEMROOT:'synthetic-system',EXTERNAL_API_KEY:'synthetic-secret',CLINIC_DB:'synthetic-private-path'});
 assert.equal(environment.PATH,'synthetic-path');assert.equal(environment.VU_VOICE_KEY,'synthetic-session-key');
 assert.equal(environment.PYTHONIOENCODING,'utf-8');assert.equal(environment.EXTERNAL_API_KEY,undefined);assert.equal(environment.CLINIC_DB,undefined);
});
