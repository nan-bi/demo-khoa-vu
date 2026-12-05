import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {pyAggregate as aggregate,pyValidate as validate,pyServiceRevenueSnapshot as serviceRevenueSnapshot,pyFinanceRoutes as financeRoutes,DEFAULT_SERVICE_KINDS} from './helpers/pythonDomain.mjs';
import './helpers/pythonRunner.mjs';
import {meetingSlides,meetingPresentation,giaoBanPresentation} from '../src/features/reports/export/meetingExport.mjs';
import {templateWorkbook,giaoBanWorkbook} from '../src/features/reports/export/templateExport.mjs';
import {DEFAULT_OPS,computeStandardGiaoBan} from '../src/features/reports/domain/standardGiaoBanModel.mjs';
import {buildBriefingTables} from '../src/features/reports/domain/briefingTables.mjs';
const demo=JSON.parse(fs.readFileSync(new URL('../tests/fixtures/service-demo.json',import.meta.url)));
const seed=JSON.parse(fs.readFileSync(new URL('../tests/fixtures/seed.json',import.meta.url)));
const catalog=seed.DANH_MUC_DV.map(r=>({code:r['Mã dịch vụ mô phỏng'],name:r['Tên đơn vị dịch vụ mô phỏng'],group:r['Nhóm']}));
const rows=validate(demo.rows,catalog).valid;
const stats=aggregate(rows,catalog,'2026-10-19','2026-10-26');
const report={id:'SN-MEETING-TEST',version:1,status:'approved',week:'2026-10-19',end:'2026-10-26',createdAt:'2026-11-12',stats,serviceRevenue:serviceRevenueSnapshot(stats.completed,{packageTypes:demo.packageTypes,serviceKinds:DEFAULT_SERVICE_KINDS},'VU'),narrative:'Nhận xét do người lập kiểm tra.',excludedCount:0};
test('Financial filters partition completed rows, unknown departments never become external',()=>{
 const sample=rows[0],data=[['VU','VU'],['VU','CDHA'],['KSKTQ','VU'],['CDHA','XETNGHIEM'],['unknown','VU']].map(([ordering_dept,performing_dept])=>({...sample,ordering_dept,performing_dept}));
 const result=financeRoutes(data);assert.deepEqual(result.map(r=>r.rows.length),[1,1,1,1,1]);assert.equal(result.reduce((n,r)=>n+r.rows.length,0),data.length);
});
test('Meeting PowerPoint and Excel retain the same frozen tariff revenue and source totals',async()=>{
 const frozen=structuredClone(report);const slides=await meetingSlides(frozen);assert.equal(slides[0].rows[1][1],new Intl.NumberFormat('vi-VN').format(stats.gross));
 assert.ok(slides.some(s=>s.note.includes('63.000.000')));assert.ok(!JSON.stringify(slides).includes('BI-RADS'));
 const {bytes}=await templateWorkbook({rows:frozen.stats.completed,catalog,serviceRevenue:frozen.serviceRevenue,meta:{id:frozen.id,from:frozen.week,toExclusive:frozen.end}});
 const book=XLSX.read(bytes,{type:'array'});assert.ok(book.SheetNames.includes('KIEM_LOI'));const pricing=XLSX.utils.sheet_to_json(book.Sheets.GIA_X_SO_LUONG,{header:1});assert.equal(pricing.find(r=>r[0]==='TỔNG PHẦN ĐỦ GIÁ')[4],63000000);
 const ppt=await meetingPresentation(frozen),zip=await JSZip.loadAsync(await ppt.write({outputType:'arraybuffer'}));const content=(await Promise.all(Object.keys(zip.files).filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p)).map(p=>zip.file(p).async('string')))).join('');assert.ok(content.includes('SN-MEETING-TEST'));assert.ok(content.includes('63.000.000'));assert.ok(content.includes('CHỜ')||content.includes('Chờ')||content.includes('chờ'));assert.deepEqual(frozen,report);
 await assert.rejects(()=>meetingSlides({...report,status:'draft'}),/duyệt/);
});
test('Standard Giao Ban model and export build multi-sheet workbook and presentation slides',async()=>{
 const computed=computeStandardGiaoBan({rows:stats.completed,periodAgg:stats,ops:DEFAULT_OPS,activeYear:'2026',rangeLabel:'2026-10-19 → 2026-10-25'});
 assert.equal(computed.rawTotal,stats.gross);
 const {bytes:xlsxBytes,fileName:xlsxName}=await giaoBanWorkbook({computed,rangeLabel:'2026-10-19 → 2026-10-25',periodAgg:stats,overviewPerfSummary:{vu:{gross:stats.gross,qty:stats.qty},other:{gross:0,qty:0}}});
 assert.ok(xlsxName.endsWith('.xlsx'));
 const wb=XLSX.read(xlsxBytes,{type:'array'});
 assert.deepEqual(wb.SheetNames,['1_TONG_QUAN_DOANH_THU','2_BS_LAM_SANG_CHI_DINH','3_LUOT_KHAM_BS_LS','4_CAN_LAM_SANG_NGUON','5_PHAU_THUAT_CAN_THIEP','6_CONG_VIEC_BS_CDHA']);
 const {bytes:pptxBytes,fileName:pptxName}=await giaoBanPresentation({computed,ops:DEFAULT_OPS,activeYear:'2026',rangeLabel:'2026-10-19 → 2026-10-25',periodAgg:stats});
 assert.ok(pptxName.endsWith('.pptx'));
 const zip=await JSZip.loadAsync(pptxBytes);
 const slideFiles=Object.keys(zip.files).filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p));
 assert.equal(slideFiles.length,21);
});

test('Briefing dashboard totals match existing slide and workbook exports without replacing the deck',async()=>{
 const computed=computeStandardGiaoBan({rows:[{service_code:'FA.01.0013',service_name:'MRI vú',completed_qty:2,completed_gross_vnd:2000000,ordering_dept:'VU',clinical_doctor:'SYN Doctor A',imaging_doctor:'SYN Doctor B'}],ops:DEFAULT_OPS});
 const payload={computed,ops:DEFAULT_OPS,rangeLabel:'SYN-2026',activeYear:'2026'};
 const tables=buildBriefingTables(payload);
 const {bytes,slideCount}=await giaoBanPresentation(payload);
 assert.equal(slideCount,21);
 const zip=await JSZip.loadAsync(bytes);
 const slide=await zip.file('ppt/slides/slide2.xml').async('string');
 assert.ok(slide.includes(new Intl.NumberFormat('vi-VN').format(tables[0].metrics[0].value)));
 const doctorSlide=await zip.file('ppt/slides/slide6.xml').async('string');
 assert.ok(doctorSlide.includes('SYN Doctor A'));
 const {bytes:excel}=await giaoBanWorkbook(payload);
 const book=XLSX.read(excel,{type:'array'});
 assert.equal(book.SheetNames.length,6);
 assert.equal(book.Sheets['1_TONG_QUAN_DOANH_THU'].B6.v,tables[0].metrics[0].value);
});
