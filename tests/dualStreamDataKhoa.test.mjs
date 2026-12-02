import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';
import {pyValidate as validate,pyAggregate as aggregate} from './helpers/pythonDomain.mjs';
import {
  partitionWorkspaceStreams,
  aggregateDeptKpiByMonth,
  rankRevenueSources,
  STREAM_SERVICE_DETAIL,
  STREAM_DEPT_SUMMARY,
  streamOfRow,
  streamOfImportFile
} from '../src/features/reports/domain/dualStream.mjs';

const seed = JSON.parse(fs.readFileSync(new URL('../tests/fixtures/seed.json', import.meta.url), 'utf8'));
const baseCatalog = seed.DANH_MUC_DV.map(r => ({
  code: r['Mã dịch vụ mô phỏng'],
  name: r['Tên đơn vị dịch vụ mô phỏng'],
  group: r['Nhóm'],
  dept: r['Khoa thực hiện mô phỏng'],
  price: r['Giá SIM-P2 (VND)']
}));

function makeCsvFile(name, text) {
  const bytes = new TextEncoder().encode(text);
  return {name, size: bytes.byteLength, arrayBuffer: async () => bytes.buffer};
}

function makeXlsxFile(name, sheetName, grid) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(grid), sheetName);
  const bytes = XLSX.write(book, {type: 'array', bookType: 'xlsx'});
  return {name, size: bytes.byteLength, arrayBuffer: async () => bytes};
}

test('Role 2 (datakhoa.csv with ANSI ? headers) parses 5 sources, target %, 6M baseline %, and ranks top revenue sources accurately', async () => {
  const ansiStyleCsv = [
    'Th?i gian,DT ngo?i trú,DT n?i trú,DT SKTQ,DT Upsale,DT CK khác,T?ng doanh thu,Ch? tiêu,TB 6 tháng ??u n?m,T? l? % so v?i ch? tiêu,T? l? % so v?i TB 6 tháng ??u n?m',
    '16/11-21/11,"256,205,542","152,964,503","193,680,000","30,572,000","40,924,000","674,346,045","768,990,641","585,951,547",88%,115%',
    ',,,,,,,,,,',
    ',"M?c ?ích c?a b?ng này: xu?t ra dashboard d?ng bi?u ??, so sánh doanh thu so v?i ch? tiêu, so sánh t?ng tr??ng doanh thu qua th?i gian theo tu?n, tháng, phân tích ngu?n doanh thu ch? y?u ??n t? ?âu",,,,,,,,,'
  ].join('\r\n');

  const state = {rows: [], hashes: [], imports: [], excluded: [], revision: 1};
  const preview = await prepareReportImport([makeCsvFile('datakhoa.csv', ansiStyleCsv)], state, baseCatalog);
  assert.equal(preview.issues.length, 0);
  assert.equal(preview.rows.length, 5);
  assert.ok(preview.rows.every(r => streamOfRow(r) === STREAM_DEPT_SUMMARY));

  commitImportState(state, preview);
  const streams = partitionWorkspaceStreams(state);
  assert.equal(streams.serviceRows.length, 0);
  assert.equal(streams.deptSummaryRows.length, 5);
  assert.equal(state.rows.length, 0);
  assert.equal(state.imports.length, 0);
  assert.equal(state.deptSummary.rows.length, 5);
  assert.equal(streams.stream2Imports.length, 1);
  assert.equal(streamOfImportFile(state.deptSummary.imports[0]), STREAM_DEPT_SUMMARY);

  const kpi = streams.deptKpiRecords[0];
  assert.equal(kpi.totalRevenue, 674346045);
  assert.equal(kpi.target, 768990641);
  assert.equal(kpi.baseline6m, 585951547);
  assert.equal(Math.round(kpi.pctTarget), 88);
  assert.equal(Math.round(kpi.pctBaseline6m), 115);

  const ranked = rankRevenueSources(streams.deptKpiRecords);
  assert.equal(ranked[0].key, 'dtNgoaiTru');
  assert.equal(ranked[0].amount, 256205542);
  assert.equal(ranked[1].key, 'dtSktq');
  assert.equal(ranked[1].amount, 193680000);
});

test('Uploading BOTH Role 1 (Service Detail sheet) and Role 2 (datakhoa.csv) for the SAME week NEVER sums or mixes them together', async () => {
  const state = {rows: [], hashes: [], imports: [], excluded: [], revision: 1};

  // 1. Upload Role 1 (Bảng chi tiết dịch vụ) for week 16 - 21 Nov: 100,000,000 VND
  const role1Grid = [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
    ['E45.02.0001', 'Khám Vú (có hẹn).', 100, 690000],
    ['FA.04.0027', 'Siêu âm tuyến vú 2 bên.', 50, 620000]
  ];
  const p1 = await prepareReportImport([makeXlsxFile('Bang_chi_tiet_2026.xlsx', '16 - 21 Nov', role1Grid)], state, baseCatalog);
  commitImportState(state, p1);
  state.revision++;

  // 2. Upload Role 2 (datakhoa.csv without Tổng doanh thu / % formulas!) for weeks 16/11-21/11 and 01/12-06/12
  const cat1 = extendCatalog(baseCatalog, state.serviceCalculation);
  const role2Csv = [
    'Thời gian,DT ngoại trú,DT nội trú,DT SKTQ,DT Upsale,DT CK khác,Chỉ tiêu,TB 6 tháng đầu năm',
    '16/11-21/11,"256,205,542","152,964,503","193,680,000","30,572,000","40,924,000","768,990,641","585,951,547"',
    '01/12-06/12,"300,000,000","180,000,000","200,000,000","40,000,000","50,000,000","768,990,641","585,951,547"'
  ].join('\n');
  const p2 = await prepareReportImport([makeCsvFile('datakhoa_multi.csv', role2Csv)], state, cat1);
  assert.equal(p2.issues.length, 0);
  commitImportState(state, p2);
  state.revision++;

  const fullCatalog = extendCatalog(baseCatalog, state.serviceCalculation);
  const streams = partitionWorkspaceStreams(state);

  // Strict separation verification for 2026-11-16 .. 2026-11-22:
  const validRole1 = validate(streams.serviceRows, fullCatalog, {suspectedDuplicates: true});
  const aggRole1 = aggregate(validRole1.valid, fullCatalog, '2026-11-16', '2026-11-22');
  assert.equal(aggRole1.gross, (100 * 690000) + (50 * 620000)); // 100,000,000 ONLY (0 VND from datakhoa!)

  const validRole2 = validate(streams.deptSummaryRows, fullCatalog, {suspectedDuplicates: true});
  const aggRole2 = aggregate(validRole2.valid, fullCatalog, '2026-11-16', '2026-11-22');
  assert.equal(aggRole2.gross, 674346045); // 674,346,045 ONLY (0 VND from Bang_chi_tiet!)

  // Verify WoW & MoM growth calculation in Role 2
  assert.equal(streams.deptKpiRecords.length, 2);
  assert.equal(streams.deptKpiRecords[1].totalRevenue, 770000000);
  assert.ok(streams.deptKpiRecords[1].growthVsPrevPct > 14);
  const monthly = aggregateDeptKpiByMonth(streams.deptKpiRecords);
  assert.equal(monthly.length, 2);
  assert.equal(monthly[0].periodLabel, 'Tháng 11/2026');
  assert.equal(monthly[1].periodLabel, 'Tháng 12/2026');

  // 3. Uploading an updated datakhoa file for 16/11-21/11 replaces 16/11-21/11 within Role 2 (never sums v1 + v2!)
  const role2UpdatedCsv = [
    'Thời gian,DT ngoại trú,DT nội trú,DT SKTQ,DT Upsale,DT CK khác',
    '16/11-21/11,260000000,150000000,190000000,30000000,40000000'
  ].join('\n');
  const p3 = await prepareReportImport([makeCsvFile('datakhoa_updated.csv', role2UpdatedCsv)], state, fullCatalog);
  commitImportState(state, p3);
  const streamsAfterUpdate = partitionWorkspaceStreams(state);
  const novRecord = streamsAfterUpdate.deptKpiRecords.find(r => r.from === '2026-11-16');
  assert.equal(novRecord.totalRevenue, 670000000);
});
