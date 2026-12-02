import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';
import {pyValidate as validate,CALCULATION_MEMORY_SPEC,pyBuildKnownServiceMemory as buildKnownServiceMemory} from './helpers/pythonDomain.mjs';
import {pythonTask} from '../src/features/backend/pythonClient.mjs';

const seed = JSON.parse(fs.readFileSync(new URL('../tests/fixtures/seed.json', import.meta.url), 'utf8'));
const baseCatalog = seed.DANH_MUC_DV.map(r => ({
  code: r['Mã dịch vụ mô phỏng'],
  name: r['Tên đơn vị dịch vụ mô phỏng'],
  group: r['Nhóm'],
  dept: r['Khoa thực hiện mô phỏng'],
  price: r['Giá SIM-P2 (VND)']
}));

function makeXlsxFile(name, sheetName, grid) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(grid), sheetName);
  const bytes = XLSX.write(book, {type: 'array', bookType: 'xlsx'});
  return {name, size: bytes.byteLength, arrayBuffer: async () => bytes};
}

test('CALCULATION_MEMORY_SPEC permanently codifies all 11 hospital service and department calculation families', () => {
  assert.equal(CALCULATION_MEMORY_SPEC.families.length, 11);
  for (const fam of CALCULATION_MEMORY_SPEC.families) {
    assert.ok(fam.id && fam.title);
    assert.ok(fam.quantityRule.length >= 20);
    assert.ok(fam.amountRule.length >= 20);
    assert.ok(fam.orderingDept && fam.performingDept);
  }
});

test('Self-learning service memory remembers newly imported services and custom rates across future price-free Excel, HIS CANONICAL, and OCR imports', async () => {
  const state = {rows: [], hashes: [], imports: [], excluded: [], revision: 1};

  // 1. Week 1: Brand-new service imported WITH unit price 1,850,000
  const week1 = makeXlsxFile('Tuan_1_2026.xlsx', '01 - 06 Dec', [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
    ['DV.MOI.2027', 'Siêu âm vú vi bọt thế hệ mới', 2, 1850000]
  ]);
  const p1 = await prepareReportImport([week1], state, baseCatalog);
  assert.equal(p1.issues.length, 0);
  assert.equal(p1.rows[0].completed_gross_vnd, 3700000);
  commitImportState(state, p1);
  state.revision++;

  // 2. Week 2: Imported with ONLY service name and quantity (NO code, NO unit price, NO formula!)
  const catAfterW1 = extendCatalog(baseCatalog, state.serviceCalculation);
  const week2 = makeXlsxFile('Tuan_2_2026.xlsx', '08 - 13 Dec', [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng'],
    [null, 'Siêu âm vú vi bọt thế hệ mới', 5]
  ]);
  const p2 = await prepareReportImport([week2], state, catAfterW1);
  assert.equal(p2.issues.length, 0);
  assert.equal(p2.rows.length, 1);
  assert.equal(p2.rows[0].service_code, 'DV.MOI.2027');
  assert.equal(p2.rows[0].unit_price_vnd, 1850000);
  assert.equal(p2.rows[0].completed_gross_vnd, 5 * 1850000);
  commitImportState(state, p2);
  state.revision++;

  // 3. Configured RETAIL rate override (2,100,000) is remembered in Week 3 & CANONICAL & Local OCR!
  state.serviceCalculation.rates = {'DV.MOI.2027': {RETAIL: 2100000}};
  const catAfterRate = extendCatalog(baseCatalog, state.serviceCalculation);

  const week3 = makeXlsxFile('Tuan_3_2026.xlsx', '15 - 20 Dec', [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng'],
    ['DV.MOI.2027', null, 3]
  ]);
  const p3 = await prepareReportImport([week3], state, catAfterRate);
  assert.equal(p3.issues.length, 0);
  assert.equal(p3.rows[0].unit_price_vnd, 2100000);
  assert.equal(p3.rows[0].completed_gross_vnd, 6300000);

  // 4. Flat CANONICAL import missing unit_price_vnd and completed_gross_vnd recalls both fixed & learned prices
  const canonicalHeaders = ['order_id', 'patient_id', 'visit_id', 'service_code', 'service_name', 'ordering_dept', 'performing_dept', 'ordered_at', 'completed_at', 'quantity', 'completed_qty', 'unit_price_vnd', 'status', 'price_mode', 'discount_known', 'in_snapshot'];
  const canonicalGrid = [
    canonicalHeaders,
    ['ORD-MEM-1', 'BN-MEM-1', 'LK-MEM-1', 'FA.04.0027', 'Siêu âm tuyến vú 2 bên.', 'VU', 'CDHA', '2026-12-21T08:00:00+07:00', '2026-12-21T09:00:00+07:00', 4, 4, null, 'HOANTHANH', 'MUALE', 0, 1],
    ['ORD-MEM-2', 'BN-MEM-2', 'LK-MEM-2', 'DV.MOI.2027', 'Siêu âm vú vi bọt thế hệ mới', 'VU', 'CDHA', '2026-12-21T08:00:00+07:00', '2026-12-21T09:00:00+07:00', 2, 2, null, 'HOANTHANH', 'MUALE', 0, 1]
  ];
  const p4 = await prepareReportImport([makeXlsxFile('HIS_khong_gia.xlsx', 'CANONICAL', canonicalGrid)], state, catAfterRate);
  assert.equal(p4.issues.length, 0);
  assert.equal(p4.rows[0].completed_gross_vnd, 4 * 568000);
  assert.equal(p4.rows[1].completed_gross_vnd, 2 * 2100000);

  // 5. Local OCR table lines with ONLY service code/name and quantity (no unit price on image!)
  const knownServices = buildKnownServiceMemory(state, catAfterRate);
  const ocrRes = await pythonTask('ocr-table', {
    name: '22-27 Dec_screenshot.png',
    knownServices,
    ocrLines: ['1 DV.MOI.2027 Siêu âm vú vi bọt thế hệ mới 4']
  });
  assert.equal(ocrRes.rows.length, 1);
  assert.equal(ocrRes.rows[0].service_code, 'DV.MOI.2027');
  assert.equal(ocrRes.rows[0].unit_price_vnd, 2100000);
  assert.equal(ocrRes.rows[0].completed_gross_vnd, 8400000);

  const finalCheck = validate([...state.rows, ...p3.rows, ...p4.rows, ...ocrRes.rows], extendCatalog(baseCatalog, {...state.serviceCalculation, additionalServices: [...(state.serviceCalculation.additionalServices || []), ...(p4.discoveredServices || [])]}), {suspectedDuplicates: true});
  assert.equal(finalCheck.issues.length, 0);
});
