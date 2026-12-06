import test from 'node:test';
import assert from 'node:assert/strict';
import {weeklyActivity,weeklyComparison,activityWeek} from '../src/features/dataWorkspace/weeklyActivity.mjs';
import {sourceIdOfRow} from '../src/features/reports/ingestion/importStages.mjs';
import {computeStandardGiaoBan} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {buildBriefingTables} from '../src/features/reports/domain/briefingTables.mjs';
import {initialDateRange} from '../shared/domain/operationalState.mjs';
const row=patch=>({status:'HOANTHANH',in_snapshot:1,service_code:'FA.01.0013',service_name:'MRI vú',completed_qty:2,completed_gross_vnd:200,completed_net_vnd:180,completed_at:'2026-11-24T00:00:00+07:00',ordering_dept:'VU',performing_dept:'CDHA',...patch});

test('Weekly comparison retains production totals and observed service rows',()=>{
 const rows=[row({}),row({completed_at:'2026-12-01',completed_qty:4}),row({service_code:'SYN-US',service_name:'Siêu âm giả lập',completed_qty:3,completed_at:'2026-12-01'})];
 const data=weeklyComparison(rows);
 assert.deepEqual(data.totals.map(item=>item.qty),[2,7]);
 assert.deepEqual(data.services.map(item=>[item.code,item.qty]),[['FA.01.0013',2],['FA.01.0013',4],['SYN-US',3]]);
 assert.equal(data.qty,9);
});

test('Alternative summary sheets for the same week are never added together',()=>{
 const first=row({source_file:'SYN.xlsx',source_sheet:'Week A',source_file_hash:'SYN',patient_id:'SUMMARY-A',visit_id:'WK-A',ordered_at:'2026-11-23',completed_qty:10});
 const second={...first,source_sheet:'Week B',completed_qty:20};
 const next={...first,source_sheet:'Next',ordered_at:'2026-11-30',completed_at:'2026-12-05',completed_qty:30};
 const ambiguous=weeklyComparison([first,second,next]);
 assert.deepEqual(ambiguous.overlaps,['2026-11-23']);
 assert.deepEqual(ambiguous.totals.map(item=>item.qty),[30]);
 const selected=weeklyComparison([first,second,next],[sourceIdOfRow(second)]);
 assert.deepEqual(selected.overlaps,[]);
 assert.deepEqual(selected.totals.map(item=>item.qty),[20,30]);
 assert.equal(selected.rows.includes(first),false);
});

test('Generated service codes align only with one explicit code for the exact same service name',()=>{
 const first=row({service_code:'SYN-MRI',service_name:'MRI giả lập',completed_qty:2});
 const second=row({service_code:'DV-AB12CD34',service_name:'MRI giả lập',completed_qty:3,completed_at:'2026-12-01'});
 const result=weeklyComparison([first,second]);
 assert.deepEqual(result.services.map(item=>[item.code,item.qty]),[['SYN-MRI',2],['SYN-MRI',3]]);
 assert.deepEqual(result.rows.map(item=>item.service_code),['SYN-MRI','DV-AB12CD34']);
 assert.equal(second.service_code,'DV-AB12CD34');
 assert.equal(result.qty,5);
 const ambiguous=weeklyComparison([first,second,{...first,service_code:'SYN-MRI-OTHER'}]);
 assert.equal(new Set(ambiguous.services.map(item=>item.code)).size,3);
});

test('Weekly totals retain service quantities and department directions without double counting',()=>{
 const rows=[row({}),row({completed_qty:3,ordering_dept:'CDHA',performing_dept:'VU'}),row({status:'HUY'}),row({service_code:'NOI-TRU-VU'}),row({in_snapshot:0}),row({completed_at:'2026-11-29T18:00:00Z',completed_qty:4})];
 const data=weeklyActivity(rows);
 assert.deepEqual(data.totals.map(item=>[item.name,item.qty]),[['2026-11-23',5],['2026-11-30',4]]);
 assert.deepEqual(data.services.map(item=>[item.week,item.code,item.qty,item.ordered,item.performed]),[['2026-11-23','FA.01.0013',5,2,3],['2026-11-30','FA.01.0013',4,4,0]]);
 assert.equal(data.qty,9);
 assert.equal(data.services.reduce((sum,item)=>sum+item.qty,0),data.qty);
 assert.equal(data.missingWeek,0);
});

test('Weekly summary rows contribute to weekly production without requiring daily details',()=>{
 const data=weeklyActivity([row({patient_id:'SUMMARY-SYN-1',visit_id:'WK-SYN-1',ordered_at:'2026-11-23',completed_at:'2026-11-28',completed_qty:52})]);
 assert.equal(data.missingWeek,0);
 assert.equal(data.totals.length,1);
 assert.equal(data.totals[0].qty,52);
 assert.equal(data.services[0].qty,52);
 assert.equal(data.services[0].week,'2026-11-23');
 assert.equal(activityWeek(row({completed_at:null})),null);
 assert.equal(weeklyActivity([row({completed_at:null})]).missingWeek,1);
});

test('Opening weekly summaries selects the entire recorded week instead of its synthetic final day',()=>{
 assert.deepEqual(initialDateRange([row({patient_id:'SUMMARY-SYN-1',visit_id:'WK-SYN-1',ordered_at:'2026-11-23T08:00:00+07:00',completed_at:'2026-11-28T17:00:00+07:00'})],'2026-12-04'),['2026-11-23','2026-11-28']);
});

test('Clinical visits use the examining doctor and explicit allocations without combining names',()=>{
 const c=computeStandardGiaoBan({rows:[row({service_code:'E45.02.0001',service_name:'Khám vú',performing_doctor_name:'SYN A',clinical_doctor:'SYN Referrer'}),row({service_code:'E45.02.0006',service_name:'Tái khám vú',clinical_doctor:'SYN B:1; SYN C:1'}),row({service_code:'E45.02.0006',service_name:'Tái khám vú',clinical_doctor:'SYN B / SYN C'})]});
 assert.deepEqual(c.clinVisitRows.map(({doctor,visits,revisits})=>[doctor,visits,revisits]),[['SYN A',2,0],['SYN B',1,1],['SYN C',1,1],['Chưa phân bổ',2,2]]);
});

test('Imaging service revenue is counted once and missing net stays disclosed',()=>{
 const c=computeStandardGiaoBan({rows:[row({}),row({imaging_doctor:'SYN Another',completed_qty:3,completed_net_vnd:null})]});
 const table=buildBriefingTables({computed:c})[6].tables[0];
 assert.deepEqual(table.rows[0],['FA.01.0013','MRI vú',5,400,'180 (thiếu 1 dòng)']);
 assert.deepEqual(table.rows.at(-1),['','Tổng',5,400,'180 (thiếu 1 dòng)']);
 assert.ok(!table.headers.includes('Bác sĩ'));
});

test('Explicit weekly visit totals override service-derived counts for the named doctor only',()=>{
 const c=computeStandardGiaoBan({rows:[row({service_code:'E45.02.0001',service_name:'Khám vú',clinical_doctor:'SYN A'})]});
 const table=buildBriefingTables({computed:c,sourceInputs:{values:{visits:{'SYN A':{value:9},'SYN B':{value:4}},revisits:{'SYN A':{value:2},'SYN B':{value:0}}}}})[3].tables[0];
 assert.deepEqual(table.rows,[['SYN A',9,2],['SYN B',4,0]]);
});

test('Explicit doctor totals do not duplicate the unassigned weekly exam total',()=>{
 const c=computeStandardGiaoBan({rows:[row({service_code:'E45.02.0001',service_name:'Khám vú',completed_qty:10})]});
 const result=buildBriefingTables({computed:c,sourceInputs:{values:{visits:{'SYN A':{value:6},'SYN B':{value:4}},revisits:{'SYN A':{value:0},'SYN B':{value:0}}}}})[3];
 assert.deepEqual(result.tables[0].rows,[['SYN A',6,0],['SYN B',4,0]]);
 assert.equal(result.tables[0].rows.reduce((sum,row)=>sum+row[1],0),10);
});

test('Source thresholds remain explicit and override conflicting local supplemental inputs',()=>{
 const result=buildBriefingTables({computed:computeStandardGiaoBan({rows:[]}),rangeLabel:'SYN',ops:{paperPeriods:{SYN:{benignCount:999,br5Count:999,over40Count:999}}},sourceInputs:{values:{benignCount:{value:52},br5PlusCount:{value:0},atLeast40Count:{value:23}}}})[1].tables[0];
 assert.deepEqual(result.rows,[['Bệnh lý siêu âm',52],['BI-RADS 4',null],['BI-RADS từ 5 trở lên',0],['Khách X-quang từ 40 tuổi',23]]);
});
