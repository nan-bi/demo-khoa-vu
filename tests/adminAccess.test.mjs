import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackend} from '../backend/server.mjs';
import {createUser,createSession,getSession} from '../backend/auth.mjs';
import {SESSION_COOKIE} from '../shared/config/legacyCompatibility.mjs';

async function fixture(t){
 const app=await createBackend({databasePath:':memory:'});t.after(()=>app.close());
 const admin=createUser(app.db,{username:'synthetic-admin',password:'Synthetic-Test-1234',role:'admin'});
 const target=createUser(app.db,{username:'synthetic-viewer',password:'Synthetic-Test-1234',role:'viewer'});
 const session=createSession(app.db,admin),targetSession=createSession(app.db,target);
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+app.server.address().port;
 const update=changes=>fetch(origin+'/api/admin/users/'+target.id,{method:'PATCH',headers:{Origin:origin,'Content-Type':'application/json',Cookie:SESSION_COOKIE+'='+session.token,'X-CSRF-Token':session.csrf},body:JSON.stringify(changes)});
 const current=()=>app.db.prepare('SELECT active,role FROM users WHERE id=?').get(target.id);
 return {app,target,targetSession,update,current};
}

test('invalid access settings are rejected before changing any field',async t=>{
 const h=await fixture(t);
 assert.equal((await h.update({active:false,role:'invalid-role'})).status,400);
 assert.deepEqual({...h.current()},{active:1,role:'viewer'});
});

test('boolean access settings are not coerced from strings',async t=>{
 const h=await fixture(t);
 assert.equal((await h.update({active:'false'})).status,400);
 assert.equal(h.current().active,1);
});

test('failed combined access changes roll back user status, session revocation and audit together',async t=>{
 const h=await fixture(t);
 h.app.db.exec("CREATE TEMP TRIGGER synthetic_reject_role BEFORE UPDATE OF role ON users WHEN NEW.role='reviewer' BEGIN SELECT RAISE(ABORT,'Synthetic blocked update'); END;");
 const before=h.app.db.prepare('SELECT COUNT(*) AS count FROM audit').get().count;
 assert.equal((await h.update({active:false,role:'reviewer'})).status,500);
 assert.deepEqual({...h.current()},{active:1,role:'viewer'});
 assert.ok(getSession(h.app.db,SESSION_COOKIE+'='+h.targetSession.token));
 assert.equal(h.app.db.prepare('SELECT COUNT(*) AS count FROM audit').get().count,before);
});
