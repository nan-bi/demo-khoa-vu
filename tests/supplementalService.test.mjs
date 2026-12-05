import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackend} from '../backend/server.mjs';
import {getWorkspace,updateWorkspace} from '../backend/workspace.mjs';
import {createUser} from '../backend/auth.mjs';
import {runPythonData,compareRevenue} from '../backend/python-data.mjs';
import {weeklyComparison} from '../src/features/dataWorkspace/weeklyActivity.mjs';
import {computeStandardGiaoBan} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';

const catalog=[{code:'SYN-BASE',name:'Synthetic baseline',group:'Dịch vụ khác',dept:'VU',price:100}];
const row=(id,from,to,sheet='SYN-WEEK-A')=>({order_id:id,patient_id:`SUMMARY-${id}`,visit_id:`WK-${id}`,service_code:'SYN-BASE',service_name:'Synthetic baseline',group:'Dịch vụ khác',status:'HOANTHANH',in_snapshot:1,quantity:2,completed_qty:2,unit_price_vnd:100,completed_gross_vnd:200,gross_order_vnd:200,completed_net_vnd:null,discount_known:0,discount_vnd:null,price_mode:'MUALE',ordered_at:from,completed_at:to,ordering_dept:'VU',performing_dept:'VU',source_file:'SYN.xlsx',source_sheet:sheet,source_file_hash:'SYN-HASH'});
const initial=()=>({version:1,revision:0,rows:[row('SYN-A','2026-11-23','2026-11-28'),row('SYN-B','2026-11-30','2026-12-05','SYN-WEEK-B')],excluded:[],imports:[{hash:'SYN-HASH',file:'SYN.xlsx',count:2}],hashes:['SYN-HASH'],logs:[],report:null});
const entry=patch=>({id:'79ca8b86-3d9a-4b0f-b9a9-0dd987c68b65',code:'SYN-NEW',name:'Synthetic additional service',price:101,quantity:3,orderingDept:'VU',performingDept:'CDHA',source:{file:'SYN.xlsx',sheet:'SYN-WEEK-A',hash:'SYN-HASH'},from:'2026-11-23',to:'2026-11-28',...patch});
const prepare=async(state,details)=> (await runPythonData('append-supplemental-service',{state,entry:details,catalog,expectedRevision:state.revision})).value;

test('Supplemental services increase only the selected week and retain the source rows',async()=>{
 const app=await createBackend({databasePath:':memory:',initialState:initial(),catalog});
 try{
  const actor=createUser(app.db,{username:'synthetic-supplement-editor',password:'Synthetic-Test-Only-2026',role:'editor'});
  const before=getWorkspace(app.db),draft=structuredClone(before);
  draft.rows.push({supplemental_entry:entry()});
  const saved=await updateWorkspace(app.db,{expectedRevision:0,state:draft,operation:'append-supplemental-service'},actor,catalog);
  assert.deepEqual(saved.rows.slice(0,2),before.rows);
  assert.deepEqual(saved.imports,before.imports);
  assert.equal(saved.rows[2].completed_gross_vnd,303);
  assert.equal(saved.rows[2].completed_net_vnd,null);
  assert.equal(saved.rows[2].source_sheet,'SYN-WEEK-A');
  assert.equal(saved.rows[2].source_kind,'SUPPLEMENTAL');
  assert.equal(saved.calculationHistory[0].actor,actor.username);
  assert.match(saved.logs[0].action,/SYN-NEW/);
  const overview=(await runPythonData('overview',{rows:saved.rows,config:saved.serviceCalculation,catalog:extendCatalog(catalog,saved.serviceCalculation),from:'2026-11-23',toExclusive:'2026-11-29',stateSummary:saved})).value;
  assert.equal(overview.periodAgg.qty,5);
  assert.equal(overview.periodAgg.gross,503);
  assert.equal(overview.deptOverview.revenue.knownRevenue,503);
  assert.equal(computeStandardGiaoBan({rows:overview.periodAgg.completed,periodAgg:overview.periodAgg}).totalGross,503);
  assert.deepEqual(weeklyComparison(saved.rows).totals.map(item=>[item.name,item.qty]),[['2026-11-23',5],['2026-11-30',2]]);
  await assert.rejects(()=>prepare(saved,entry()),/đã được lưu/);
  await assert.rejects(()=>prepare(saved,entry({id:'6e0ad9b0-31bb-44eb-8874-46194d1bc49d'})),/đã được bổ sung/);
  await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:draft,operation:'append-supplemental-service'},actor,catalog));
  assert.equal(getWorkspace(app.db).rows.length,3);
 }finally{await app.close();}
});

test('A confirmed supplemental unit price overrides configured rates for that row only',async()=>{
 const state=initial();state.serviceCalculation={packageTypes:{},serviceKinds:{},rates:{'SYN-BASE':{RETAIL:999}}};
 const draft=await prepare(state,entry({code:'SYN-BASE',name:'Synthetic baseline',price:150,quantity:1.5}));
 assert.deepEqual(draft.serviceCalculation,state.serviceCalculation);
 assert.equal(draft.rows[2].completed_gross_vnd,225);
 const compared=await compareRevenue([draft.rows[0],draft.rows[2]],state.serviceCalculation);
 assert.equal(compared.match,true);
 assert.equal(compared.python.knownRevenue,2223);
 const defaults=initial();defaults.rows[0].service_code='SYN-DV001';defaults.rows[0].service_name='Synthetic exam';
 const extra=await prepare(defaults,entry());
 const originalKind=(await compareRevenue([defaults.rows[0]],{})).python.lines[0].kind;
 assert.equal((await compareRevenue([extra.rows[0]],extra.serviceCalculation)).python.lines[0].kind,originalKind);
});

test('Supplemental inputs reject invalid quantities, prices, codes and unrelated source periods',async()=>{
 const state=initial();
 for(const patch of [{quantity:0},{quantity:-1},{quantity:0.0000001},{price:-1},{price:1.2},{price:Number.MAX_SAFE_INTEGER,quantity:2},{code:''},{name:''},{code:'NOI-TRU-VU'},{code:'SYN-BASE',name:'Wrong existing name'},{from:'2026-11-01'},{to:'2026-12-05'},{source:{file:'OTHER.xlsx',sheet:'SYN-WEEK-A',hash:'OTHER'}},{orderingDept:'NOI',performingDept:'CDHA'}]){
  await assert.rejects(()=>prepare(state,entry(patch)));
 }
 const free=await prepare(state,entry({price:0}));
 assert.equal(free.rows.at(-1).completed_gross_vnd,0);
 const fractional=await prepare(state,entry({price:1000000,quantity:'0.000001'}));
 assert.equal(fractional.rows.at(-1).completed_gross_vnd,1);
 assert.equal((await compareRevenue([fractional.rows.at(-1)],fractional.serviceCalculation)).match,true);
 assert.deepEqual(state,initial());
});

test('Saving a supplement requires editing authority, an unlocked source and unchanged calculated amounts',async()=>{
 const app=await createBackend({databasePath:':memory:',initialState:initial(),catalog});
 try{
  const actor=createUser(app.db,{username:'synthetic-save-editor',password:'Synthetic-Test-Only-2026',role:'editor'});
  const before=getWorkspace(app.db),draft=await prepare(before,entry());
  await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:draft},actor,catalog));
  for(const role of ['viewer','reviewer'])await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:draft,operation:'append-supplemental-service'},{...actor,role},catalog));
  for(const mutate of [s=>s.rows.at(-1).completed_gross_vnd++,s=>s.rows.at(-1).completed_net_vnd=0,s=>s.rows[0].completed_qty++,s=>s.imports.push({file:'OTHER.xlsx'})]){
   const altered=structuredClone(draft);mutate(altered);
   await assert.rejects(()=>updateWorkspace(app.db,{expectedRevision:0,state:altered,operation:'append-supplemental-service'},actor,catalog));
  }
  await assert.rejects(()=>prepare({...before,report:{status:'draft'}},entry()));
  assert.deepEqual(getWorkspace(app.db),before);
 }finally{await app.close();}
});
