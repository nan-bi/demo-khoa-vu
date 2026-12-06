import test from 'node:test';
import assert from 'node:assert/strict';
import {computeStandardGiaoBan,DEFAULT_OPS} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {buildBriefingTables} from '../src/features/reports/domain/briefingTables.mjs';

const row=patch=>({service_code:'FA.01.0013',service_name:'MRI vú',completed_qty:2,completed_gross_vnd:200,ordering_dept:'VU',clinical_doctor:'BS Giả Lập A',imaging_doctor:'BS Giả Lập B',...patch});
const compute=rows=>computeStandardGiaoBan({rows,ops:structuredClone(DEFAULT_OPS),rangeLabel:'test-period'});

test('Only explicitly marked upsale services contribute to upsale counts',()=>{
 const result=compute([row({}),row({service_code:'FA.04.TEST',service_name:'Siêu âm vi mạch',completed_qty:3})]);
 assert.equal(result.upsaleMri,0);
 assert.equal(result.upsaleDhmVm,0);
 assert.equal(result.mriTotal,2);
 assert.equal(result.usTotal,3);
 const marked=compute([row({service_name:'MRI vú UpSale'}),row({service_code:'FA.04.TEST',service_name:'Siêu âm vi mạch UpSale',completed_qty:3})]);
 assert.equal(marked.upsaleMri,2);
 assert.equal(marked.upsaleDhmVm,3);
});

test('Doctor totals retain actual names and ambiguous ownership stays unassigned',()=>{
 const result=compute([row({imaging_doctor:'BS Giả Lập B'}),row({clinical_doctor:'BS Giả Lập A, BS Giả Lập C',imaging_doctor:'BS Giả Lập B, BS Giả Lập D',completed_qty:3})]);
 assert.equal(result.clinMatrixRows.find(r=>r.doctor==='BS Giả Lập A')?.mri,2);
 assert.equal(result.clinMatrixRows.find(r=>r.doctor==='Chưa phân bổ')?.mri,3);
 assert.equal(result.cdhaRows.find(r=>r.doctor==='BS Giả Lập B')?.mri,2);
 assert.equal(result.cdhaRows.find(r=>r.doctor==='Chưa phân bổ')?.mri,3);
 assert.equal(result.cdhaRows.reduce((sum,r)=>sum+r.mri,0),5);
});

test('Zero source totals stay zero and manual revenue mismatches are visible',()=>{
 const result=computeStandardGiaoBan({rows:[row({})],periodAgg:{gross:0},ops:{...DEFAULT_OPS,revenueOverrides:{p:{outpatientGross:200,totalGross:500}}},rangeLabel:'p'});
 assert.equal(result.rawTotal,0);
 assert.equal(result.revenueDifference,300);
});

test('Unrelated KPI periods cannot replace the selected target',()=>{
 const result=computeStandardGiaoBan({rows:[row({})],ops:DEFAULT_OPS,deptKpiRecords:[{totalRevenue:999,target:1,baseline6m:1}]});
 assert.equal(result.target,DEFAULT_OPS.target);
});

test('Upsale revenue is counted once and source details reconcile with the four sources',()=>{
 const c=compute([row({service_name:'MRI UpSale',ordering_dept:'KSKTQ'}),row({ordering_dept:'KSKTQ',performing_room:'Khu vực Một',completed_gross_vnd:100}),row({ordering_dept:'CDHA',completed_gross_vnd:50})]);
 assert.equal(c.outpatientGross,200);
 assert.equal(c.ksktqGross,100);
 assert.equal(c.otherDeptGross,50);
 assert.equal(c.totalGross,350);
 assert.equal(c.outpatientDetails['UpSale từ SKTQ'],200);
 assert.equal(c.ksktqSites['Khu vực Một'],100);
 assert.equal(c.revenueDifference,0);
});

test('Seven briefing tables keep ordering, scoped manual inputs and original numeric chart values',()=>{
 const c=compute([row({}),row({service_code:'E45.02.0001',service_name:'Khám vú',completed_qty:1})]);
 const ops={...DEFAULT_OPS,paperPeriods:{a:{benignCount:0,workDays:{'BS Giả Lập A':3}}}};
 const slides=buildBriefingTables({computed:c,ops,rangeLabel:'a'});
 assert.deepEqual(slides.map(s=>s.id),[1,2,3,4,5,6,7]);
 assert.equal(slides[0].charts[0].series[0].values[0],c.totalGross);
 assert.equal(slides[1].tables[0].rows[0][1],0);
 assert.equal(slides[1].tables[0].displayRows[1][1],'Chưa có dữ liệu');
 assert.equal(slides[3].tables[0].rows[0][1],1);
 const next=buildBriefingTables({computed:c,ops,rangeLabel:'b'});
 assert.equal(next[1].tables[0].rows[0][1],null);
 assert.equal(next[3].tables[0].rows[0][1],1);
 assert.equal(slides[2].tables[0].rows[0][2],2);
 assert.equal(slides[6].tables[0].rows[0][2],2);
});

test('Clinical specialist indications keep the doctor table without the bar chart',()=>{
 const c=compute([row({})]);
 const slides=buildBriefingTables({computed:c});
 const clinical=slides.find(slide=>slide.id===3);
 assert.deepEqual(clinical.charts,[]);
 assert.deepEqual(clinical.tables[0].headers,['Bác sĩ','SLUT','MRI','MRI sàng lọc','SA vi mạch','SA đàn hồi mô','CEM']);
 assert.deepEqual(clinical.tables[0].rows,[['BS Giả Lập A',0,2,0,0,0,0]]);
 assert.ok(slides.filter(slide=>[1,2].includes(slide.id)).every(slide=>slide.charts.length>0));
});

test('Clinical visit section only shows visits and revisits per doctor without working days or charts',()=>{
 const computed=compute([row({service_code:'E45.02.0001',service_name:'Khám vú',clinical_doctor:'SYN A'}),row({service_code:'E45.02.0006',service_name:'Tái khám vú',clinical_doctor:'SYN B',completed_qty:1})]);
 const section=buildBriefingTables({computed,sourceInputs:{values:{workDays:{'SYN A':{value:5}}}}})[3];
 assert.deepEqual(section.tables[0].headers,['Bác sĩ','Lượt khám','Tái khám']);
 assert.deepEqual(section.tables[0].rows,[['SYN A',2,0],['SYN B',1,1]]);
 assert.deepEqual(section.charts,[]);
 assert.deepEqual(section.metrics,[]);
 assert.ok(!section.tables[0].title.includes('Ngày làm việc'));
});

test('Source, procedure and imaging doctor sections retain their tables without bar charts',()=>{
 const c=compute([row({}),row({service_code:'SYN-PT',service_name:'Phẫu thuật vú',completed_qty:3})]);
 const slides=buildBriefingTables({computed:c});
 for(const id of [5,6,7]){
  const slide=slides.find(item=>item.id===id);
  assert.deepEqual(slide.charts,[],`Section ${id} must omit the bar chart`);
  assert.equal(slide.tables.length,1);
  assert.ok(slide.tables[0].rows.length>0);
 }
 assert.deepEqual(slides[4].tables[0].rows,c.clsSourceRows.map(r=>[r.source,...['sa2d1b','sa2d2b','sa3d','sadhm','savm','xq2d1b','xq2d2b','xq3d1b','xq3d2b','cem','mri','total'].map(key=>r[key])]));
 assert.deepEqual(slides[5].tables[0].rows,Object.entries(c.procedures).filter(([key])=>key!=='PHCN'));
 assert.deepEqual(slides[6].tables[0].rows.at(-1).slice(0,3),['','Tổng',5]);
});

test('Revenue differences and missing amounts remain visible instead of becoming complete totals',()=>{
 assert.equal(computeStandardGiaoBan({rows:[row({})],ops:{...DEFAULT_OPS,revenueOverrides:{p:{totalGross:999}}},rangeLabel:'p'}).revenueDifference,799);
 const missing=compute([row({completed_gross_vnd:null})]);
 assert.equal(missing.missingRevenueRecords,1);
 assert.equal(compute([row({completed_gross_vnd:0})]).missingRevenueRecords,0);
});

test('Comparisons use user inputs for the current period without a hardcoded target',()=>{
 const c=compute([row({completed_gross_vnd:200})]);
 const empty=buildBriefingTables({computed:c,ops:DEFAULT_OPS,rangeLabel:'a'})[0];
 assert.deepEqual(empty.charts[0].series[0].values,[200,null,null]);
 assert.equal(empty.metrics[1].value,null);
 const ops={paperPeriods:{a:{comparisonTarget:400,comparisonBaseline:100}}};
 const confirmed=buildBriefingTables({computed:c,ops,rangeLabel:'a'})[0];
 assert.equal(confirmed.metrics[1].value,'50.0');
 assert.equal(confirmed.metrics[2].value,'200.0');
 assert.equal(buildBriefingTables({computed:c,ops,rangeLabel:'b'})[0].metrics[1].value,null);
 const zero=buildBriefingTables({computed:c,ops:{paperPeriods:{a:{comparisonTarget:0}}},rangeLabel:'a'})[0];
 assert.equal(zero.charts[0].series[0].values[1],0);
 assert.equal(zero.metrics[1].value,null);
});

test('Vietnamese service names preserve imaging and surgery counts without known codes',()=>{
 const c=compute([row({service_code:'SYN-XQ',service_name:'X-quang vú',completed_qty:4,ordering_dept:'CDHA'}),row({service_code:'SYN-PT',service_name:'Phẫu thuật vú',completed_qty:1}),row({service_code:'SYN-TP',service_name:'Tiểu phẫu',completed_qty:2})]);
 assert.equal(c.xqTotal,4);
 assert.equal(c.clsSourceRows.find(r=>r.source==='CK Khác').xq2d2b,4);
 assert.equal(c.procedures['Phẫu thuật'],1);
 assert.equal(c.procedures['Tiểu phẫu'],2);
 assert.equal(c.intervTotal,3);
});

test('Package membership alone cannot turn PK Vu services into SKTQ or guess unknown sources',()=>{
 const c=compute([row({service_code:'FA.04.SYN',service_name:'Siêu âm vú',price_mode:'TRONGGOI'}),row({service_code:'FA.04.UNKNOWN',service_name:'Siêu âm vú',ordering_dept:'Chưa xác minh',completed_gross_vnd:100})]);
 assert.equal(c.clsSourceRows.find(r=>r.source==='Khu vực Một').sa2d2b,2);
 assert.equal(c.clsSourceRows.find(r=>r.source==='SKTQ').total,0);
 assert.equal(c.clsSourceRows.find(r=>r.source==='Chưa rõ nguồn')?.total,2);
 assert.equal(c.unclassifiedRevenueRecords,1);
 assert.equal(c.outpatientGross,200);
 assert.equal(c.totalGross,300);
 assert.equal(c.revenueDifference,100);
});
