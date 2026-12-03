import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';
import {emptyWorkspace} from '../shared/domain/operationalState.mjs';
import {partitionWorkspaceStreams} from '../src/features/reports/domain/dualStream.mjs';
import {resolveEffectiveSheetScope} from '../src/features/reports/domain/weeklySheetRollup.mjs';
import {pyValidate as validate, pyAggregate as aggregate} from './helpers/pythonDomain.mjs';

const baseCatalogData = JSON.parse(fs.readFileSync(new URL('../shared/data/baseCatalog.json', import.meta.url), 'utf8'));
const fixedServices = JSON.parse(fs.readFileSync(new URL('../shared/data/fixedSheetServices.json', import.meta.url), 'utf8'));
const baseCatalog = baseCatalogData.DANH_MUC_DV.map(r => ({
  code: r['Mã dịch vụ mô phỏng'],
  name: r['Tên đơn vị dịch vụ mô phỏng'],
  group: r['Nhóm'],
  dept: r['Khoa thực hiện mô phỏng'],
  price: r['Giá SIM-P2 (VND)']
}));
const knownCodes = new Set([...baseCatalog.map(c => c.code), ...fixedServices.map(s => s.code)]);

function makeMultiSheetWorkbook(name, sheets) {
  const wb = XLSX.utils.book_new();
  for (const [sheetName, grid] of sheets) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(grid), sheetName);
  }
  const bytes = XLSX.write(wb, {type: 'array', bookType: 'xlsx'});
  return {name, size: bytes.byteLength, arrayBuffer: async () => bytes};
}

test('Multi-sheet weekly vs monthly roll-up, missing=0, added new service, and duplicate quarantine', async () => {
  const state = emptyWorkspace();

  // Workbook with 3 sheets in November 2026:
  // - Sheet 1 ('02-07 Nov'): Khám vú (10 * 690k = 6.9M)
  // - Sheet 2 ('02-07 Nov_BS Trinh' — SAME week as Sheet 1!): Khám vú (12 * 690k = 8.28M)
  // - Sheet 3 ('16-21 Nov' — non-overlapping week, omits Khám vú -> 0, adds brand-new service WITHOUT STT):
  //   New service 'Xét nghiệm đột biến vú mới 2026' (SL=2, Giá=1,500,000 -> 3,000,000)
  const wbFile = makeMultiSheetWorkbook('bao_cao_thang_11.xlsx', [
    [
      '02-07 Nov',
      [
        ['STT', 'Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
        [1, 'E45.02.0001', 'Khám Vú (có hẹn).', 10, 690000]
      ]
    ],
    [
      '02-07 Nov_BS Trinh',
      [
        ['STT', 'Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
        [1, 'E45.02.0001', 'Khám Vú (có hẹn).', 12, 690000]
      ]
    ],
    [
      '16-21 Nov',
      [
        ['STT', 'Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
        [null, 'DV-MOI-2026', 'Xét nghiệm đột biến vú mới 2026', 2, 1500000]
      ]
    ]
  ]);

  const preview = await prepareReportImport([wbFile], state, baseCatalog);
  assert.equal(preview.issues.length, 0);
  commitImportState(state, preview);
  state.revision++;

  const catalog = extendCatalog(baseCatalog, state.serviceCalculation);
  const streams = partitionWorkspaceStreams(state);
  assert.equal(streams.serviceStages.length, 3);

  // 1. Weekly mode ('16-21 Nov'): ONLY computes '16-21 Nov' (3,000,000 VND); unmentioned E45.02.0001 is 0!
  const sheet3Stage = streams.serviceStages.find(s => s.sheetName === '16-21 Nov');
  const weekScope3 = resolveEffectiveSheetScope({
    fileRows: streams.serviceRows,
    stages: streams.serviceStages,
    activeStageId: sheet3Stage.id,
    dateRange: ['2026-11-16', '2026-11-22'],
    baseCodeSet: knownCodes
  });
  assert.equal(weekScope3.mode, 'week');
  assert.equal(weekScope3.chosenStage.addedServices.length, 1);
  assert.equal(weekScope3.chosenStage.addedServices[0].code, 'DV-MOI-2026');
  const aggWeek3 = aggregate(validate(weekScope3.scopedRows, catalog).valid, catalog, '2026-11-16', '2026-11-23');
  assert.equal(aggWeek3.gross, 3000000);
  const unmentionedExam = aggWeek3.table.find(r => r.code === 'E45.02.0001');
  assert.equal(unmentionedExam.qty, 0);
  assert.equal(unmentionedExam.gross, 0);

  // 2. Weekly mode on overlapping week ('02-07 Nov') NEVER sums '02-07 Nov' + '02-07 Nov_BS Trinh'!
  const sheet1Stage = streams.serviceStages.find(s => s.sheetName === '02-07 Nov');
  const weekScope1 = resolveEffectiveSheetScope({
    fileRows: streams.serviceRows,
    stages: streams.serviceStages,
    activeStageId: sheet1Stage.id,
    dateRange: ['2026-11-02', '2026-11-08'],
    baseCodeSet: knownCodes
  });
  const aggWeek1 = aggregate(validate(weekScope1.scopedRows, catalog).valid, catalog, '2026-11-02', '2026-11-09');
  assert.equal(aggWeek1.gross, 10 * 690000); // 6,900,000 only — NOT 6.9M + 8.28M!

  // 3. Monthly mode ('2026-11-01' -> '2026-11-30') detects overlapping week '2026-11-02' and pauses double-counting until chosen!
  const monthUnresolved = resolveEffectiveSheetScope({
    fileRows: streams.serviceRows,
    stages: streams.serviceStages,
    dateRange: ['2026-11-01', '2026-11-30'],
    monthSelections: {},
    baseCodeSet: knownCodes
  });
  assert.equal(monthUnresolved.mode, 'month');
  assert.equal(monthUnresolved.unresolvedOverlaps, true);
  assert.equal(monthUnresolved.overlapGroups.length, 1);
  const groupIds = monthUnresolved.overlapGroups[0].stages.map(s => s.id);
  const bothScope = resolveEffectiveSheetScope({fileRows: streams.serviceRows, stages: streams.serviceStages, dateRange: ['2026-11-01', '2026-11-30'], monthSelections: {[monthUnresolved.overlapGroups[0].weekKey]: {mode: 'both', stageIds: groupIds}}});
  assert.equal(bothScope.unresolvedOverlaps, false);
  assert.equal(bothScope.scopedRows.length, streams.serviceRows.length);
  const staleScope = resolveEffectiveSheetScope({fileRows: streams.serviceRows, stages: streams.serviceStages, dateRange: ['2026-11-01', '2026-11-30'], monthSelections: {[monthUnresolved.overlapGroups[0].weekKey]: {mode: 'both', stageIds: groupIds.slice(1)}}});
  assert.equal(staleScope.unresolvedOverlaps, true);
  // Only non-conflicting week ('16-21 Nov' = 3,000,000) is summed before staff picks the '02-07 Nov' winner
  const aggMonthBeforePick = aggregate(validate(monthUnresolved.scopedRows, catalog).valid, catalog, '2026-11-01', '2026-12-01');
  assert.equal(aggMonthBeforePick.gross, 3000000);

  // Staff selects '02-07 Nov_BS Trinh' (12 * 690k = 8,280,000) for week '2026-11-02' -> Monthly total = 8,280,000 + 3,000,000 = 11,280,000!
  const sheet2Stage = streams.serviceStages.find(s => s.sheetName === '02-07 Nov_BS Trinh');
  const overlapKey = monthUnresolved.overlapGroups[0].weekKey;
  const monthResolved = resolveEffectiveSheetScope({
    fileRows: streams.serviceRows,
    stages: streams.serviceStages,
    dateRange: ['2026-11-01', '2026-11-30'],
    monthSelections: {[overlapKey]: {mode: 'single', stageId: sheet2Stage.id}},
    baseCodeSet: knownCodes
  });
  assert.equal(monthResolved.unresolvedOverlaps, false);
  const aggMonthAfterPick = aggregate(validate(monthResolved.scopedRows, catalog).valid, catalog, '2026-11-01', '2026-12-01');
  assert.equal(aggMonthAfterPick.gross, 12 * 690000 + 3000000);

  // 4. Duplicate service inside the SAME weekly sheet is quarantined for doctor/staff check (NEVER summed!)
  const dupSheetFile = makeMultiSheetWorkbook('trung_dich_vu.xlsx', [
    [
      '23-28 Nov',
      [
        ['STT', 'Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
        [1, 'E45.02.0001', 'Khám Vú (có hẹn).', 5, 690000],
        [2, 'E45.02.0001', 'Khám Vú (có hẹn).', 7, 690000]
      ]
    ]
  ]);
  const dupPreview = await prepareReportImport([dupSheetFile], state, catalog);
  assert.equal(dupPreview.existingConflicts.length, 0); // Completely isolated from bao_cao_thang_11.xlsx!
  assert.equal(dupPreview.issues.length, 2); // Both duplicate rows quarantined for staff/doctor check!
  assert.match(dupPreview.issues[0].reasons.join(' '), /Trùng dịch vụ trong cùng sheet tuần/);
  const checkedDup = validate(dupPreview.rows, catalog, {suspectedDuplicates: true});
  assert.equal(checkedDup.valid.length, 0); // Zero automatic double-counting!
});
