import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {computeStandardGiaoBan,DEFAULT_OPS} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {buildBriefingTables} from '../src/features/reports/domain/briefingTables.mjs';
import {buildPaperBriefingSupplement,isPaperProcedure} from '../src/features/reports/domain/paperBriefingSupplement.mjs';

const row=patch=>({service_code:'FA.04.SYN',service_name:'Siêu âm vú',completed_qty:2,completed_gross_vnd:200,ordering_dept:'VU',clinical_doctor:'BS Một',imaging_doctor:'BS Hai',...patch});
const supplement=({rows=[],ops={},rangeLabel='SYN',sourceInputs={}}={})=>buildPaperBriefingSupplement({rows,computed:computeStandardGiaoBan({rows,ops,rangeLabel}),ops,rangeLabel,sourceInputs});

test('Supplement adds seven sections without mutating the original briefing model, rows or configuration',()=>{
 const rows=[row({}),row({service_code:'E45.02.0001',service_name:'Khám vú'})];
 const ops=structuredClone(DEFAULT_OPS),computed=computeStandardGiaoBan({rows,ops});
 const before=structuredClone({rows,ops,computed,legacy:buildBriefingTables({computed,ops})});
 const sections=buildPaperBriefingSupplement({rows,ops,computed});
 assert.deepEqual(sections.map(section=>section.id),[1,2,3,4,5,6,7]);
 assert.deepEqual({rows,ops,computed,legacy:buildBriefingTables({computed,ops})},before);
 for(const id of [3,4,5,6,7])assert.deepEqual(before.legacy[id-1].charts,[]);
});

test('Four-source revenue chart includes upsale once and retains source zero amounts',()=>{
 const sections=supplement({rows:[row({service_name:'Siêu âm UpSale',completed_gross_vnd:300}),row({ordering_dept:'KSKTQ',completed_gross_vnd:200}),row({ordering_dept:'CDHA',completed_gross_vnd:100}),row({service_code:'NOI-TRU-VU',service_name:'Nội trú',completed_gross_vnd:0})]});
 assert.deepEqual(sections[0].charts[0].series[0].values,[300,200,100,0]);
 assert.equal(sections[0].charts[0].series[0].values.reduce((sum,value)=>sum+value,0),600);
});

test('Working days use matching source doctors before scoped manual input and never use sample schedules',()=>{
 const rows=[row({service_code:'E45.02.0001',service_name:'Khám vú',clinical_doctor:'BS Một'})];
 const ops={...DEFAULT_OPS,paperPeriods:{SYN:{workDays:{'BS Một':6}}}};
 const sourceInputs={values:{workDays:{Một:{value:0}}}};
 const section=supplement({rows,ops,sourceInputs})[3];
 assert.deepEqual(section.tables[0].rows,[['BS Một',0]]);
 assert.equal(section.days[0].source.value,0);
 assert.equal(supplement({rows,ops})[3].days[0].value,6);
 assert.equal(supplement({rows,ops,rangeLabel:'OTHER'})[3].days[0].value,null);
 assert.equal(supplement({rows,ops:DEFAULT_OPS})[3].days[0].value,null);
 const conflict=supplement({rows,ops,sourceInputs:{...sourceInputs,conflicts:[{key:'workDays',doctor:'BS Một'}]}})[3];
 assert.equal(conflict.days[0].value,null);
 assert.equal(conflict.days[0].conflict,true);
});

test('Pathology and age charts preserve threshold labels, zeros and unknown or conflicting values',()=>{
 const sourceInputs={values:{benignCount:{value:0},br5PlusCount:{value:1},atLeast40Count:{value:7}},conflicts:[{key:'br4Count'}]};
 const section=supplement({rows:[row({})],sourceInputs,ops:{paperPeriods:{SYN:{br4Count:20}}}})[1];
 assert.deepEqual(section.charts[0].categories,['Bệnh lý siêu âm','BI-RADS 4','BI-RADS từ 5 trở lên','Khách X-quang từ 40 tuổi']);
 assert.deepEqual(section.charts[0].series[0].values,[0,null,1,7]);
 assert.deepEqual(supplement()[1].charts[0].series[0].values,[null,null,null,null]);
});

test('Doctor matching retains Vietnamese accents so distinct source identities cannot share working days',()=>{
 const rows=[row({service_code:'E45.02.0001',service_name:'Khám vú',clinical_doctor:'BS Một'}),row({service_code:'E45.02.0001',service_name:'Khám vú',clinical_doctor:'BS Mot'})];
 const section=supplement({rows,sourceInputs:{values:{workDays:{Một:{value:5},Mot:{value:2}}}}})[3];
 assert.deepEqual(section.tables[0].rows,[['BS Một',5],['BS Mot',2]]);
});

test('Only doctors in the selected weekly file appear even when saved manual settings contain other names',()=>{
 const rows=[row({service_code:'E45.02.0001',service_name:'Khám vú',clinical_doctor:'BS Một'})];
 const section=supplement({rows,ops:{paperPeriods:{SYN:{workDays:{'BS Cũ':4,'BS Một':5}}}}})[3];
 assert.deepEqual(section.days.map(item=>item.doctor),['BS Một']);
});

test('Clinical service columns use the selected weekly source names instead of a fixed specialty list',()=>{
 const sections=supplement({rows:[row({service_code:'NEW-SYN-1',service_name:'Dịch vụ mới trong tuần',group:'Chẩn đoán hình ảnh'})]});
 assert.ok(JSON.stringify(sections[2]).includes('Dịch vụ mới trong tuần'));
 assert.ok(!sections[2].tables.flatMap(table=>table.headers).includes('MRI sàng lọc'));
});

test('SKTQ sites retain actual names and service quantities without inferring people or sites from money',()=>{
 const rows=[row({ordering_dept:'KSKTQ',performing_room:'Khu vực Một'}),row({service_code:'FA.05.SYN',service_name:'X-quang UpSale',performing_room:'Khu vực Hai',completed_qty:3}),row({ordering_dept:'KSKTQ',service_code:'KSKTQ-SUM',service_name:'Tổng doanh thu',completed_qty:1,completed_gross_vnd:999999}),row({ordering_dept:'VU',performing_room:'Khu vực Ba'})];
 assert.deepEqual(supplement({rows})[1].tables[0].rows,[['Khu vực Một',2,0],['Khu vực Hai',0,3]]);
});

test('Summary service quantities cannot become doctor revisit counts and source thresholds take precedence',()=>{
 const rows=[row({service_code:'E45.02.0006',service_name:'Tái khám',patient_id:'SUMMARY-SYN',visit_id:'WK-SYN'})];
 const sections=supplement({rows,sourceInputs:{values:{visits:{'BS Một':{value:20}},br5Count:{value:0},br5PlusCount:{value:1}}}});
 assert.deepEqual(sections[3].charts[0].series.map(series=>series.values),[[20],[null]]);
 assert.equal(sections[1].charts[0].categories[2],'BI-RADS từ 5 trở lên');
 assert.equal(sections[1].charts[0].series[0].values[2],1);
});

test('Intervention details retain Excel quantities and source money without counting histology or rehabilitation',()=>{
 const rows=[row({service_code:'E03.0348',service_name:'Sinh thiết kim lõi dưới hướng dẫn siêu âm',completed_qty:5,completed_gross_vnd:123,source_row:26}),row({service_code:'E03.0348',service_name:'Sinh thiết kim lõi dưới hướng dẫn siêu âm',completed_qty:2,completed_gross_vnd:0,source_row:122}),row({service_code:'25.3016',service_name:'Xét nghiệm mô bệnh học sinh thiết',completed_qty:13,completed_gross_vnd:26000}),row({service_code:'E04.SYN',service_name:'Phục hồi chức năng bằng siêu âm',completed_qty:4}),row({service_code:'FA.07.0059',service_name:'VAE',completed_qty:1,completed_gross_vnd:null})];
 assert.equal(isPaperProcedure(rows[2]),false);
 assert.equal(isPaperProcedure(rows[3]),false);
 const section=supplement({rows})[5];
 assert.deepEqual(section.tables[0].rows[0],['E03.0348','Sinh thiết kim lõi dưới hướng dẫn siêu âm',7,123,'26, 122']);
 assert.equal(section.tables[0].rows.length,2);
 assert.equal(section.tables[0].rows[1][3],'0 (thiếu 1 dòng)');
 assert.deepEqual(section.charts[0].series[0].values,[7,1]);
});

test('Imaging doctors receive each service once and ambiguous allocations remain unassigned',()=>{
 const rows=[row({}),row({service_code:'E03.0348',service_name:'CNB dưới hướng dẫn siêu âm',completed_qty:3,imaging_doctor:'BS Hai, BS Ba'}),row({service_code:'FA.05.CEM',service_name:'CEM',completed_qty:4,imaging_doctor:'BS Hai:1, BS Ba:3'}),row({service_code:'25.3016',service_name:'Mô bệnh học sinh thiết',completed_qty:50})];
 const section=supplement({rows})[6];
 assert.deepEqual(section.tables[0].headers,['Bác sĩ','Siêu âm vú','CNB dưới hướng dẫn siêu âm','CEM']);
 assert.deepEqual(section.tables[0].rows,[['BS Hai',2,0,1],['Chưa phân bổ',0,3,0],['BS Ba',0,0,3]]);
 assert.equal(section.charts[0].series.flatMap(series=>series.values).reduce((sum,value)=>sum+value,0),9);
});

test('Source activity charts separate CEM and X-ray and do not count guided procedures as ultrasound',()=>{
 const sections=supplement({rows:[row({}),row({service_code:'FA.05.CEM',service_name:'CEM',completed_qty:1}),row({service_code:'FA.05.SYN',service_name:'X-quang vú',completed_qty:3}),row({service_code:'E03.0348',service_name:'CNB dưới hướng dẫn siêu âm',completed_qty:4})]});
 assert.deepEqual(sections[4].charts[0].categories,['Siêu âm vú','CEM','X-quang vú']);
 assert.deepEqual(sections[4].charts[0].series.map(series=>series.values),[[2,1,3]]);
 assert.equal(sections[5].charts[0].series[0].values[0],4);
});

test('Additive UI keeps seven sections, source read-only inputs and accessible exact zero values',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'});
 try{
  const {default:Component}=await server.ssrLoadModule('/src/features/reports/components/PaperBriefingSupplement.jsx');
  const rows=[row({service_code:'E45.02.0001',service_name:'Khám vú'})];
  const html=renderToStaticMarkup(React.createElement(Component,{rows,computed:computeStandardGiaoBan({rows}),ops:{},rangeLabel:'SYN',updateOps:()=>{},sourceInputs:{values:{workDays:{'BS Một':{value:0}}}}}));
  assert.deepEqual([...html.matchAll(/id="paper-supplement-(\d)"/g)].map(match=>Number(match[1])),[1,2,3,4,5,6,7]);
  const dayInput=(html.match(/<input\b[^>]*>/g)||[]).find(tag=>tag.includes('Ngày làm việc'));
  assert.ok(dayInput.includes('readonly'));
  assert.equal(Number(dayInput.match(/value="([^"]*)"/)[1]),0);
  assert.ok(html.includes('Chưa có dữ liệu trong kỳ'));
  assert.ok(!html.includes('Xuất PowerPoint'));
  assert.ok(!html.includes('width:2%'));
 }finally{await server.close();}
});

test('Briefing comparisons render spreadsheet rows with labeled source columns and exact missing or zero values',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'});
 try{
  const {default:Component}=await server.ssrLoadModule('/src/features/reports/components/PaperBriefingSupplement.jsx');
  const rows=[row({service_name:'Siêu âm tuần mới',imaging_doctor:'BS Hai',completed_qty:11}),row({service_code:'FA.05.SYN',service_name:'X-quang tuần mới',ordering_dept:'KSKTQ',imaging_doctor:'',completed_qty:657})];
  const html=renderToStaticMarkup(React.createElement(Component,{rows,computed:computeStandardGiaoBan({rows}),ops:{},sourceInputs:{values:{benignCount:{value:0}}},updateOps:()=>{}}));
  const imaging=html.split('id="paper-supplement-7"')[1];
  assert.ok(!html.includes('paper-track'));
  assert.ok(html.includes('paper-sheet'));
  assert.ok(imaging.includes('<table'));
  assert.ok(imaging.includes('Tổng dịch vụ thực hiện'));
  assert.ok(imaging.includes('BS Hai'));
  assert.ok(imaging.includes('657'));
  assert.ok(html.includes('Siêu âm tuần mới'));
  assert.ok(html.includes('X-quang tuần mới'));
  assert.ok(html.includes('Chưa có dữ liệu'));
  assert.ok(html.includes('>0</span>'));
  assert.ok(html.includes('ant-table-cell-fix-left'));
 }finally{await server.close();}
});
