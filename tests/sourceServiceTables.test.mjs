import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {buildSourceServiceTables,withSourceServiceTables} from '../src/features/reports/domain/sourceServiceTables.mjs';
import {buildPaperBriefingSupplement} from '../src/features/reports/domain/paperBriefingSupplement.mjs';
import {computeStandardGiaoBan,DEFAULT_OPS} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {buildBriefingTables} from '../src/features/reports/domain/briefingTables.mjs';

const row=patch=>({service_code:'SYN-NEW',service_name:'Kỹ thuật mới của tuần',group:'Chẩn đoán hình ảnh',completed_qty:3,completed_gross_vnd:1200,ordering_dept:'VU',clinical_doctor:'BS Một',imaging_doctor:'BS Hai',...patch});
const tables=rows=>buildSourceServiceTables(rows,computeStandardGiaoBan({rows}));

test('New service codes and source names appear without requiring a predefined service list',()=>{
 const result=tables([row({})]);
 assert.deepEqual(result.clinical.headers,['Bác sĩ','Kỹ thuật mới của tuần']);
 assert.deepEqual(result.clinical.rows,[['BS Một',3]]);
 assert.deepEqual(result.imaging.rows,[['BS Hai',3]]);
 assert.deepEqual(result.sources.rows,[['Khu vực Một',3,3]]);
 assert.deepEqual(result.serviceRevenue.rows,[['SYN-NEW','Kỹ thuật mới của tuần',3,1200],['','Tổng',3,1200]]);
});

test('Changing weekly files replaces doctors and services while the calculation stays the same',()=>{
 const first=tables([row({source_file:'SYN-A.xlsx',source_sheet:'SYN-WEEK-A'})]);
 const second=tables([row({source_file:'SYN-B.xlsx',source_sheet:'SYN-WEEK-B',service_code:'SYN-NEXT',service_name:'Kỹ thuật khác tuần sau',clinical_doctor:'BS Ba',imaging_doctor:'BS Bốn',completed_qty:7})]);
 assert.deepEqual(first.clinical.rows,[['BS Một',3]]);
 assert.deepEqual(second.clinical.headers,['Bác sĩ','Kỹ thuật khác tuần sau']);
 assert.deepEqual(second.clinical.rows,[['BS Ba',7]]);
 assert.deepEqual(second.imaging.rows,[['BS Bốn',7]]);
 assert.ok(!JSON.stringify(second).includes('Kỹ thuật mới của tuần'));
 assert.ok(!JSON.stringify(second).includes('BS Một'));
 assert.ok(!JSON.stringify(second).includes('BS Hai'));
});

test('Known codes keep the uploaded service names and duplicate names retain separate source codes',()=>{
 const result=tables([row({service_code:'FA.01.0013',service_name:'Tên MRI trong file'}),row({service_code:'SYN-A',service_name:'Tên trùng'}),row({service_code:'SYN-B',service_name:'Tên trùng',completed_qty:2})]);
 assert.deepEqual(result.clinical.headers,['Bác sĩ','Tên MRI trong file','Tên trùng (SYN-A)','Tên trùng (SYN-B)']);
 assert.deepEqual(result.clinical.rows,[['BS Một',3,3,2]]);
});

test('Procedure eligibility uses fixed rules but its displayed names and quantities come from the weekly file',()=>{
 const result=tables([row({service_code:'SYN-PROC-NEW',service_name:'Tên thủ thuật mới trong file',group:'Can thiệp',completed_qty:2,completed_gross_vnd:900}),row({service_code:'SYN-LAB',service_name:'Xét nghiệm mô bệnh học sinh thiết',completed_qty:10}),row({service_code:'NOI-TRU-VU',service_name:'Nội trú',completed_qty:1})]);
 assert.deepEqual(result.procedures.rows,[['Tên thủ thuật mới trong file',2,900]]);
 assert.equal(result.interventionQty,2);
 assert.deepEqual(result.imaging.rows,[['BS Hai',2]]);
});

test('Empty weeks contain no saved doctors or services and ambiguous assignments are not divided equally',()=>{
 const empty=tables([]);
 assert.deepEqual(empty.clinical.headers,['Bác sĩ']);
 assert.deepEqual(empty.clinical.rows,[]);
 assert.deepEqual(empty.imaging.rows,[]);
 const result=tables([row({clinical_doctor:'BS Một, BS Ba',imaging_doctor:'BS Hai:1'})]);
 assert.deepEqual(result.clinical.rows,[['Chưa phân bổ',3]]);
 assert.deepEqual(result.imaging.rows,[['BS Hai',1],['Chưa phân bổ',2]]);
 const computed=computeStandardGiaoBan({rows:[],ops:DEFAULT_OPS});
 const supplement=buildPaperBriefingSupplement({rows:[],computed,ops:{paperPeriods:{SYN:{workDays:{'BS Cũ':5}}}},rangeLabel:'SYN'});
 assert.deepEqual(supplement[3].days,[]);
});

test('Dashboard table adaptation leaves the original export model and source totals unchanged',()=>{
 const rows=[row({})],computed=computeStandardGiaoBan({rows}),original=buildBriefingTables({computed});
 const before=structuredClone({computed,original});
 const adapted=withSourceServiceTables(original,tables(rows));
 assert.deepEqual(adapted[2].tables[0].headers,['Bác sĩ','Kỹ thuật mới của tuần']);
 assert.deepEqual({computed,original},before);
 assert.equal(computed.totalGross,1200);
 assert.equal(adapted[6].tables[0].rows[0][1],'Kỹ thuật mới của tuần');
});

test('Service revenue keeps every source variant separate and never turns missing amounts into complete totals',()=>{
 const result=tables([row({service_name:'Biến thể Một',completed_net_vnd:0}),row({service_name:'Biến thể Hai',completed_qty:2,completed_gross_vnd:null,completed_net_vnd:null})]);
 assert.deepEqual(result.serviceRevenue.headers.slice(-2),['Doanh thu nguồn trước giảm (VND)','Sau giảm đã biết (VND)']);
 assert.deepEqual(result.serviceRevenue.rows,[['SYN-NEW','Biến thể Một',3,1200,0],['SYN-NEW','Biến thể Hai',2,'0 (thiếu 1 dòng)','0 (thiếu 1 dòng)'],['','Tổng',5,'1.200 (thiếu 1 dòng)','0 (thiếu 1 dòng)']]);
});

test('Rendered dashboard derives its table columns from the selected source instead of specialty placeholders',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'});
 try{
  const {default:Component}=await server.ssrLoadModule('/src/features/reports/components/BriefingTablesDashboard.jsx');
  const rows=[row({})];
  const html=renderToStaticMarkup(React.createElement(Component,{rows,periodAgg:{gross:1200},ops:DEFAULT_OPS,sourceInputs:{},rangeLabel:'SYN',sourceKey:'SYN-A',updateOps:()=>{}}));
  assert.ok(html.includes('Kỹ thuật mới của tuần'));
  assert.ok(html.includes('BS Một'));
  assert.ok(html.includes('BS Hai'));
  assert.ok(!html.includes('MRI sàng lọc'));
  assert.ok(!html.includes('SA vi mạch'));
  const changed=[row({service_name:'Kỹ thuật tuần mới',clinical_doctor:'BS Ba',imaging_doctor:'BS Bốn'})];
  const next=renderToStaticMarkup(React.createElement(Component,{rows:changed,periodAgg:{gross:1200},ops:DEFAULT_OPS,sourceInputs:{},rangeLabel:'SYN',sourceKey:'SYN-B',updateOps:()=>{}}));
  assert.ok(!next.includes('Kỹ thuật mới của tuần'));
  assert.ok(!next.includes('BS Một'));
  assert.ok(!next.includes('BS Hai'));
  assert.ok(next.includes('Kỹ thuật tuần mới'));
 }finally{await server.close();}
});
