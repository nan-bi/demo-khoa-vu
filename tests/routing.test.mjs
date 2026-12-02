import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pyRevenueScope as revenueScope,pyBreastAggregate as breastAggregate,pyValidate as validate,pyAggregate as aggregate} from './helpers/pythonDomain.mjs';
const seed=JSON.parse(fs.readFileSync(new URL('../tests/fixtures/seed.json',import.meta.url)));
const catalog=seed.DANH_MUC_DV.map(r=>({code:r['Mã dịch vụ mô phỏng'],group:r['Nhóm']}));
const base=()=>({...seed.CANONICAL[0],order_id:'ORDER-01',patient_id:'PATIENT-01',visit_id:'VISIT-01',ordered_at:'2026-10-23T09:00:00+07:00',completed_at:'2026-10-23T10:00:00+07:00',in_snapshot:1});
test('Bốn luồng theo khoa thực tế; tên dịch vụ không quyết định địa bàn',()=>{
 const cases=[['VU','VU','VU_INTERNAL'],['VU','CDHA','VU_OUTBOUND'],['KSKTQ','VU','VU_INBOUND'],['NOI','CDHA','EXTERNAL_UNRELATED']];
 const rows=cases.map(([ordering_dept,performing_dept],i)=>({...base(),order_id:'OR-'+i,visit_id:'V-'+i,ordering_dept,performing_dept}));
 const s=revenueScope(rows);
 cases.forEach(([,,expected],i)=>assert.equal(s.records[i].label,expected));
 assert.equal(s.included.length,2);
 assert.equal(s.excluded.length,2);
});
test('Khoa thiếu không bị giấu vào nhóm ngoài phạm vi',()=>{
 for(const changed of [{ordering_dept:null},{performing_dept:'UNKNOWN'}]){
  const s=revenueScope([{...base(),...changed}]);
  assert.equal(s.records[0].label,null);
  assert.equal(s.pending.length,1);
 }
});
test('Không suy ra giảm giá, không làm tròn hay thay số liệu nguồn',()=>{
 const a={...base(),gross_order_vnd:null,discount_known:0,completed_net_vnd:null};
 const s=breastAggregate([a],catalog,'2026-10-23','2026-10-24');
 assert.equal(s.missing,1);
 assert.equal(s.net,0);
});
test('Hủy, hoàn tiền và trùng xung đột không được cộng',()=>{
 const a=base();
 assert.equal(breastAggregate([{...a,status:'HUY',completed_qty:0,completed_gross_vnd:0,completed_net_vnd:null,completed_at:null}],catalog,'2026-10-23','2026-10-24').qty,0);
 assert.equal(validate([a,{...a,quantity:2}],catalog).valid.length,0);
 assert.equal(validate([a,{...a,source_file:'other.csv'}],catalog).duplicates.length,1);
});
test('Ngày hoàn thành theo +07, ngày cuối gồm đủ',()=>{
 const a={...base(),ordered_at:'2026-10-22T16:59:00Z',completed_at:'2026-10-22T17:00:00Z'};
 const s=aggregate([a],catalog,'2026-10-23','2026-10-24');
 assert.equal(s.ordered.length,0);
 assert.equal(s.gross,a.completed_gross_vnd);
});
