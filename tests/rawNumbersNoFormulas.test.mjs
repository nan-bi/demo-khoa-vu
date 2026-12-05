import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';
import {pyValidate as validate,pyAggregate as aggregate} from './helpers/pythonDomain.mjs';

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

test('Weekly Excel with ALL formulas, unit prices, and total rows deleted still computes 100% exact 7-section revenue', async () => {
  // Raw numbers ONLY: no =D*E, no =SUM(...), no =D-E-F, no =C142+C143, and unit prices omitted!
  const grid = [
    ['Dịch vụ', null, 'Mã dịch vụ', 'Số lượng', 'Giá tiền', 'Thành tiền', 'Công việc của bác sĩ CĐHA', null, 'Công việc của bác sĩ lâm sàng', null],
    [null, null, null, null, null, null, 'Mười', 'Sáu', 'Hai', 'Một'],
    // 1. MAIN Khu vực Một (even Số lượng on row 1 is blank -> summed from Hai=8 + Một=5 = 13; Giá tiền & Thành tiền blank!)
    [1, 'E45.02.0006', 'Tái khám vú.', null, null, null, null, null, 8, 5],
    [2, 'E45.02.0001', 'Khám Vú (có hẹn).', 71, null, null, null, null, 35, 36],
    [3, 'FA.04.0027', 'Siêu âm tuyến vú 2 bên.', 54, null, null, 30, 24, null, null],
    // Explicit 0 in Số lượng must NOT be overridden by CĐHA workload (already counted in Upsale below)
    [4, 'FA.04.0145', 'Siêu âm vi mạch 2 bên', 0, null, null, 1, null, null, null],
    ['Tổng', null, null, null, null, null, null, null, null, null],
    // 2. Chỉ định khác (no STT, no Thành tiền, shorthand / code price auto-lookup)
    ['Chỉ định khác', null, null, null, null, null],
    ['Tên bác sĩ', 'Mã dịch vụ', 'Tên dịch vụ', null, null, null],
    ['16/11', 24.5098, 'Vi khuẩn nuôi cấy, định danh và kháng thuốc hệ thống tự động', 1, null, null],
    ['Bốn', null, 'CEM', 1, null, null],
    // 3. Xét nghiệm máu (no STT, raw Tiền only, no Tổng)
    ['Xét nghiệm máu', null, null, null, null, null],
    ['STT', 'PID', null, null, 'Tiền', null],
    [null, 820062661, null, null, 450000, null],
    [null, 816055957, null, null, 1167880, null],
    // 4. Upsale KSKTQ (Số lượng blank -> summed from clinical doctors Hai=2 + Một=4 = 6; Giá tiền & Thành tiền deleted!)
    ['Upsale KSKTQ', null, null, null, null, null],
    ['STT', 'Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền', 'Thành tiền'],
    [1, null, 'Xquang 3D 2 bên', null, null, null, null, null, 2, 4],
    [2, null, 'Vi mạch 2 bên', 1, null, null],
    // 5. KSKTQ Khu vực Một & Hai (Tổng SA/XQ summary rows completely deleted -> auto-sums Khu vực Một + Hai raw counts, ignores Khu vực Ba!)
    ['Siêu âm KSKTQ Khu vực Một và Hai', null, null, null, null, null],
    ['STT', 'Ngày thực hiện', 'Tổng siêu âm', 'Br 2', 'Br 3', 'Br 4', 'Br 5', 'Tổng XQ2D', 'Tổng XQ3D'],
    ['Khu vực Một', null, 147, 23, 41, 13, 0, 51, 8],
    ['Khu vực Hai', null, 116, 27, 35, 4, 0, 47, 5],
    ['Khu vực Ba', null, 60, 16, 32, 7, 0, 2, 13],
    // 6. Nội trú (Thành tiền =D-E-F deleted -> auto-calculates Tổng doanh thu - Dược - VTTH)
    ['Nội trú', null, null, null, null, null, null],
    ['STT', 'Ngày vv', 'PID/Visit', 'Tổng doanh thu', 'Dược', 'VTTH', 'Thành tiền'],
    [1, '18/11/2026', '814036292 (3632498)', 131694526, 5719809, 8558104, null],
    // 7. CK khác (Giá tiền & Thành tiền deleted -> shorthand price lookup)
    ['CK khác', null, null, null, null, null],
    [null, null, 'Số lượng', 'Giá tiền', 'Thành tiền'],
    ['Xquang3D', null, 4, null, null],
    ['Siêu âm', null, 10, null, null]
  ];

  const state = {rows: [], hashes: [], imports: [], excluded: [], revision: 1};
  const file = makeXlsxFile('So_lieu_khong_cong_thuc_2026.xlsx', '16 - 21 Nov', grid);
  const preview = await prepareReportImport([file], state, baseCatalog);
  assert.equal(preview.issues.length, 0);

  commitImportState(state, preview);
  const fullCatalog = extendCatalog(baseCatalog, state.serviceCalculation);
  const checked = validate(state.rows, fullCatalog, {suspectedDuplicates: true});
  assert.equal(checked.issues.length, 0);
  const agg = aggregate(checked.valid, fullCatalog, '2026-11-16', '2026-11-22');

  const expectedMain = (13 * 330000) + (71 * 690000) + (54 * 568000) + (0 * 710000); // 83,952,000
  const expectedOtherOrder = 690000 + 2160000; // 2,850,000
  const expectedBlood = 450000 + 1167880; // 1,617,880
  const expectedUpsale = (6 * 1500000) + (1 * 710000); // 9,710,000
  const expectedKsktq = ((147 + 116) * 355000) + ((51 + 47) * 850000) + ((8 + 5) * 1500000); // 196,165,000
  const expectedInpatient = 131694526 - 5719809 - 8558104; // 117,416,613
  const expectedOtherDept = (4 * 1500000) + (10 * 568000); // 11,680,000
  const expectedGrandTotal = expectedMain + expectedOtherOrder + expectedBlood + expectedUpsale + expectedKsktq + expectedInpatient + expectedOtherDept;

  assert.equal(agg.gross, expectedGrandTotal);
  assert.equal(agg.completed.length, 15);
});

test('Minimal Sheet1 with ONLY service code/name and quantity (no date in tab, no prices, no formulas) calculates exact Dashboard totals', async () => {
  const grid = [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng'],
    ['E45.02.0001', 'Khám Vú (có hẹn).', 10],
    ['FA.04.0027', 'Siêu âm tuyến vú 2 bên.', 25],
    [null, 'MRI thường', 2]
  ];
  const state = {rows: [], hashes: [], imports: [], excluded: [], revision: 1};
  const file = makeXlsxFile('Chi_co_con_so.xlsx', 'Sheet1', grid);
  const preview = await prepareReportImport([file], state, baseCatalog);
  assert.equal(preview.issues.length, 0);
  assert.equal(preview.rows.length, 3);
  const total = preview.rows.reduce((s, r) => s + r.completed_gross_vnd, 0);
  assert.equal(total, (10 * 690000) + (25 * 568000) + (2 * 3700000));
});
