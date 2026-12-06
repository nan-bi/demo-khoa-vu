import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {computeStandardGiaoBan,DEFAULT_OPS} from '../src/features/reports/domain/standardGiaoBanModel.mjs';

test('Source supplemental values do not ask for confirmation and table headers omit repeated dates',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Supplemental}=await server.ssrLoadModule('/src/features/reports/components/SupplementalInput.jsx');
  const {default:Briefing}=await server.ssrLoadModule('/src/features/reports/components/BriefingTables.jsx');
  const source=renderToStaticMarkup(React.createElement(Supplemental,{label:'SYN metric',source:{value:0,file:'SYN.xlsx',sheet:'SYN-SHEET',row:133},value:52,decision:'not-needed'}));
  assert.ok(source.includes('value="0"'));
  assert.ok(source.toLowerCase().includes('readonly'));
  assert.ok(!source.includes('Xác nhận bổ sung'));
  assert.ok(!source.includes('Cần bổ sung'));
  assert.ok(source.includes('SYN metric'));
  assert.ok(!source.includes('Từ file:'));
  assert.ok(!source.includes('SYN.xlsx'));
  assert.ok(!source.includes('SYN-SHEET'));
  assert.ok(!source.includes('dòng 133'));
  const missing=renderToStaticMarkup(React.createElement(Supplemental,{label:'SYN missing',value:null}));
  const missingInput=(missing.match(/<input\b[^>]*>/g)||[]).find(tag=>tag.includes('aria-label="SYN missing"'));
  assert.ok(missingInput);
  assert.ok(!/\s(?:disabled|readonly)(?:\s|=|>)/i.test(missingInput));
  const html=renderToStaticMarkup(React.createElement(Briefing,{computed:computeStandardGiaoBan({rows:[]}),ops:DEFAULT_OPS,rangeLabel:'SYN-DATE',updateOps:()=>{}}));
  assert.ok(!html.includes('SYN-DATE'));
 }finally{await server.close();}
});

test('All seven briefing tables are visible in order without a table picker',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Briefing}=await server.ssrLoadModule('/src/features/reports/components/BriefingTables.jsx');
  const html=renderToStaticMarkup(React.createElement(Briefing,{computed:computeStandardGiaoBan({rows:[]}),ops:DEFAULT_OPS,updateOps:()=>{}}));
  assert.deepEqual([...html.matchAll(/id="giao-ban-table-(\d)"/g)].map(match=>Number(match[1])),[1,2,3,4,5,6,7]);
  assert.ok(!html.includes('Chọn bảng số liệu giao ban'));
  assert.ok(!html.includes('Xem cả 7 bảng'));
 }finally{await server.close();}
});

test('Weekly activity UI includes summary production and service totals without daily placeholders',async t=>{
 const errors=t.mock.method(console,'error',()=>{});
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Workspace}=await server.ssrLoadModule('/src/features/dataWorkspace/DataWorkspace.jsx');
  const rows=[{order_id:'SYN-WEEK',patient_id:'SUMMARY-SYN-1',visit_id:'WK-SYN-1',status:'HOANTHANH',in_snapshot:1,service_code:'SYN-MRI',service_name:'MRI giả lập',completed_qty:52,completed_gross_vnd:5200,completed_at:'2026-11-28',ordered_at:'2026-11-23',ordering_dept:'VU',performing_dept:'CDHA'}];
  const html=renderToStaticMarkup(React.createElement(Workspace,{state:{rows,excluded:[],revision:0,imports:[],dataEdits:[]},catalog:[],dateRange:['2026-11-23','2026-11-28'],validOrderIds:['SYN-WEEK'],scopedOrderIds:['SYN-WEEK'],onGo:()=>{}}));
  assert.ok(!html.includes('Chỉ tiêu biểu đồ'));
  assert.ok(!html.includes('Theo bác sĩ lâm sàng / chỉ định'));
  assert.ok(html.includes('Sản lượng theo tuần và dịch vụ tổng theo tuần'));
  assert.ok(html.includes('Dịch vụ tổng theo tuần'));
  assert.ok(!html.includes('Theo nhóm dịch vụ · doanh thu nguồn trước giảm (VND)'));
  assert.ok(!html.includes('dw-bars'));
  assert.ok(html.includes('52 dịch vụ, xem dữ liệu'));
  assert.ok(html.includes('MRI giả lập'));
  assert.ok(!html.includes('Chưa có dữ liệu theo ngày'));
  assert.ok(!html.includes('chưa phân bổ vào từng ngày'));
  assert.ok(!html.includes('So sánh sản lượng từng dịch vụ qua các tuần'));
  assert.ok(!html.includes('Biểu đồ so sánh từng dịch vụ qua các tuần'));
  assert.ok(!html.includes('dw-week-service'));
  assert.ok(html.includes('<title>23/11/2026 – 29/11/2026: 52 dịch vụ</title>'));
  assert.ok(!errors.mock.calls.some(call=>String(call.arguments[0]).includes('title element')));
 }finally{await server.close();}
});

test('The source selector presents each choice once for single and multiple sheets',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Workspace}=await server.ssrLoadModule('/src/features/dataWorkspace/DataWorkspace.jsx');
  const row={order_id:'SYN-SOURCE-A',status:'HOANTHANH',in_snapshot:1,service_code:'SYN-US',service_name:'Dịch vụ giả lập',completed_qty:1,completed_gross_vnd:100,completed_at:'2026-11-24',ordering_dept:'VU',performing_dept:'VU',source_file:'SYN.xlsx',source_sheet:'SYN-A'};
  const render=rows=>renderToStaticMarkup(React.createElement(Workspace,{state:{rows,excluded:[],revision:0,imports:[],dataEdits:[]},catalog:[],dateRange:['2026-11-23','2026-11-29'],validOrderIds:rows.map(r=>r.order_id),scopedOrderIds:rows.map(r=>r.order_id),onGo:()=>{}}));
  const sourceChoices=html=>html.match(/class="dw-sources">([\s\S]*?)<\/div>/)?.[1]||'';
  const single=sourceChoices(render([row]));
  assert.equal((single.match(/<button\b/g)||[]).length,1);
  assert.ok(single.includes('SYN-A'));
  const multiple=sourceChoices(render([row,{...row,order_id:'SYN-SOURCE-B',source_sheet:'SYN-B'}]));
  assert.equal((multiple.match(/<button\b/g)||[]).length,3);
  assert.ok(multiple.includes('Nguồn đang xem'));
  assert.ok(multiple.includes('SYN-A'));
  assert.ok(multiple.includes('SYN-B'));
 }finally{await server.close();}
});

test('Revenue tables remain while both redundant header and toolbar rows are removed',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Panel}=await server.ssrLoadModule('/src/features/reports/components/AllRevenuePanel.jsx');
  const rows=[{order_id:'SYN-1',service_code:'SYN-SA',service_name:'Dịch vụ giả lập',status:'HOANTHANH',in_snapshot:1,completed_qty:1,completed_gross_vnd:100,completed_net_vnd:100,performing_dept:'VU'},{order_id:'SYN-2',service_code:'SYN-SA',service_name:'Dịch vụ giả lập',status:'HOANTHANH',in_snapshot:1,completed_qty:2,completed_gross_vnd:200,completed_net_vnd:200,performing_dept:'CDHA'}];
  const precomputed={byPerforming:[{key:'VU',label:'Khoa Một',records:1,qty:1,knownRevenue:100,missingRecords:0},{key:'CDHA',label:'Chẩn đoán hình ảnh',records:1,qty:2,knownRevenue:200,missingRecords:0}],byOrdering:[],byRoute:[],byBilling:[],revenue:{knownRevenue:300,missingRecords:0,lines:[{key:'SYN-SA-RETAIL',code:'SYN-SA',name:'Dịch vụ giả lập',type:'RETAIL',kind:'US',price:100,qty:3,revenue:300,recordCount:2,basis:'Giá giả lập'}]}};
  const html=renderToStaticMarkup(React.createElement(Panel,{rows,precomputed,catalog:[{code:'SYN-SA',name:'Dịch vụ giả lập',group:'Siêu âm',dept:'VU'}]}));
  const tables=html.match(/<table\b[\s\S]*?<\/table>/g)||[];
  assert.equal(tables.length,2);
  assert.ok(tables[0].includes('Khoa Một'));
  assert.ok(tables[0].includes('Chẩn đoán hình ảnh'));
  assert.ok(tables[1].includes('Dịch vụ giả lập'));
  assert.ok(tables[1].includes('300'));
  assert.ok(!html.includes('Phạm vi khoa thực hiện'));
  assert.ok(!html.includes('Tìm dịch vụ trong bảng doanh thu'));
  assert.ok(!html.includes('Xuất Excel'));
  assert.ok(!/<h2[^>]*>Doanh thu theo (khoa|dịch vụ)<\/h2>/.test(html));
  assert.ok(!html.includes('role="tablist"'));
  assert.ok(!html.includes('Danh sách dịch vụ đã thực hiện'));
 }finally{await server.close();}
});

test('Briefing charts omit explanatory notes and retain reconciliation warnings and input labels',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Briefing}=await server.ssrLoadModule('/src/features/reports/components/BriefingTables.jsx');
  const computed={...computeStandardGiaoBan({rows:[],ops:DEFAULT_OPS}),revenueDifference:100,missingRevenueRecords:1,unclassifiedRevenueRecords:1};
  const html=renderToStaticMarkup(React.createElement(Briefing,{computed,ops:DEFAULT_OPS,updateOps:()=>{},rangeLabel:'SYN-2026',activeYear:'2026'}));
  assert.ok(!html.includes('Bảy bảng theo mẫu giấy, xem cùng kỳ với dữ liệu nguồn.'));
  assert.ok(!html.includes('paper-note'));
  assert.ok(!html.includes('Dùng hai mốc có cùng độ dài kỳ'));
  assert.ok(html.includes('ant-alert-error'));
  assert.ok(html.includes('dòng chưa có số tiền hợp lệ'));
  assert.ok(html.includes('dòng chưa xác định được nguồn doanh thu'));
  assert.ok(html.includes('Chỉ tiêu áp dụng cho kỳ (VND)'));
  assert.ok(html.includes('<table'));
 }finally{await server.close();}
});

test('Date and import controls retain their labels and locked-period state without tutorial notes',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:DateControls}=await server.ssrLoadModule('/src/components/DateControls.jsx');
  const {default:ColumnMapping}=await server.ssrLoadModule('/src/features/reports/components/ColumnMapping.jsx');
  const dateProps={range:['2026-12-01','2026-12-07'],onChange:()=>{}};
  const dates=renderToStaticMarkup(React.createElement(DateControls,dateProps));
  const locked=renderToStaticMarkup(React.createElement(DateControls,{...dateProps,disabled:true}));
  assert.ok(dates.includes('Chọn tuần báo cáo'));
  assert.ok(!dates.includes('Chọn tuần hoặc cả tháng trên lịch'));
  assert.ok(locked.includes('Kỳ của bản báo cáo đã chốt'));
  const mapping=renderToStaticMarkup(React.createElement(ColumnMapping,{table:{columns:['SYN-COL'],rows:[{'SYN-COL':'SYN-VALUE'}]},onApply:()=>{}}));
  assert.ok(mapping.includes('Ánh xạ cột SYN-COL'));
  assert.ok(mapping.includes('SYN-VALUE'));
  assert.ok(!mapping.includes('ant-alert-info'));
  assert.ok(!mapping.includes('Giữ nguyên file nguồn và mẫu báo cáo xuất'));
 }finally{await server.close();}
});

test('Comparison benchmarks remain editable when source data is locked',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Briefing}=await server.ssrLoadModule('/src/features/reports/components/BriefingTables.jsx');
  const computed=computeStandardGiaoBan({rows:[],ops:DEFAULT_OPS});
  const html=renderToStaticMarkup(React.createElement(Briefing,{computed,ops:DEFAULT_OPS,updateOps:()=>{},rangeLabel:'SYN-2026',activeYear:'2026',canEdit:false}));
  const inputs=html.match(/<input\b[^>]*>/g)||[];
  for(const label of ['Chỉ tiêu áp dụng cho kỳ (VND)','Doanh thu tham chiếu (VND)']){
   const input=inputs.find(tag=>tag.includes(`aria-label="${label}"`));
   assert.ok(input,`Missing comparison input: ${label}`);
   assert.ok(!/\sdisabled(?:\s|=|>)/.test(input),`Comparison input must accept typing: ${label}`);
  }
 }finally{await server.close();}
});

test('Supplemental service fields provide editable code, name, price and quantity controls',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {SupplementalServiceFields}=await server.ssrLoadModule('/src/features/reports/components/SupplementalServiceModal.jsx');
  const {Form}=await import('antd');
  const html=renderToStaticMarkup(React.createElement(Form,{initialValues:{orderingDept:'VU',performingDept:'VU'}},React.createElement(SupplementalServiceFields)));
  const inputs=html.match(/<input\b[^>]*>/g)||[];
  for(const label of ['Mã dịch vụ bổ sung','Tên dịch vụ bổ sung','Đơn giá dịch vụ bổ sung','Số lượng dịch vụ bổ sung']){
   const input=inputs.find(tag=>tag.includes(`aria-label="${label}"`));
   assert.ok(input,`Missing supplemental service input: ${label}`);
   assert.ok(!/\s(?:disabled|readonly)(?:\s|=|>)/i.test(input));
  }
  assert.ok(html.includes('Thành tiền:'));
 }finally{await server.close();}
});

test('Part two renders period comparison charts and the summary table immediately without an expansion control',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Dashboard}=await server.ssrLoadModule('/src/features/reports/components/DeptGrowthDashboard.jsx');
  const records=[{key:'SYN-WEEK',periodLabel:'Synthetic week',from:'2026-11-23',to:'2026-11-29',totalRevenue:100,target:200,baseline6m:125,dtNgoaiTru:100,dtNoiTru:0,dtSktq:0,dtUpsale:0,dtCkKhac:0,pctTarget:50,pctBaseline6m:80,growthVsPrevPct:null}];
  const html=renderToStaticMarkup(React.createElement(Dashboard,{records,dateRange:['2026-11-23','2026-11-29'],onUpload:()=>{}}));
  const comparison=html.match(/<div\b[^>]*id="dept-period-comparison"[^>]*>/)?.[0];
  assert.ok(comparison);
  assert.ok(!/\shidden(?:\s|=|>)/.test(comparison));
  assert.ok(html.includes('Biểu đồ Doanh thu vs Chỉ tiêu'));
  assert.ok(html.includes('Phân tích Nguồn doanh thu'));
  assert.ok(html.includes('Bảng tổng hợp Nguồn doanh thu'));
  assert.ok(html.includes('Tổng doanh thu thực đạt'));
  assert.ok(!html.includes('So sánh qua các Tuần / Kỳ'));
  assert.ok(!html.includes('Ẩn so sánh tuần / kỳ'));
 }finally{await server.close();}
});
