import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState, removeUploadedFile} from '../src/features/reports/ingestion/commitImport.mjs';
import {extendCatalog} from '../shared/domain/serviceCatalog.mjs';
import {emptyWorkspace} from '../shared/domain/operationalState.mjs';
import {pyValidate as validate,pyAggregate as aggregate} from './helpers/pythonDomain.mjs';
import {
  detectPreviewDirection,
  partitionWorkspaceStreams,
  STREAM_SERVICE_DETAIL,
  STREAM_DEPT_SUMMARY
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

test('Auto-detect direction, store into 2 separate partitions, prevent multi-file accumulation, and allow deleting old uploaded files', async () => {
  const state = emptyWorkspace();

  // 1. Upload File A (Service Detail — Phần 1): 10 * 690,000 = 6,900,000 VND
  const fileA = makeXlsxFile('tuan_1_old.xlsx', '16 - 21 Nov', [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
    ['E45.02.0001', 'Khám Vú (có hẹn).', 10, 690000]
  ]);
  const prevA = await prepareReportImport([fileA], state, baseCatalog);
  const dirA = detectPreviewDirection(prevA);
  assert.equal(dirA.stream, STREAM_SERVICE_DETAIL);
  commitImportState(state, prevA);
  state.revision++;

  assert.equal(state.rows.length, 1);
  assert.equal(state.deptSummary.rows.length, 0);

  // 2. Upload File B (Service Detail — Phần 1, same week!): 25 * 690,000 = 17,250,000 VND
  // Must NOT accumulate 10 + 25 = 35! Default chosenServiceFile is the newly uploaded File B (25 units ONLY).
  const cat1 = extendCatalog(baseCatalog, state.serviceCalculation);
  const fileB = makeXlsxFile('tuan_1_new.xlsx', '16 - 21 Nov', [
    ['Mã dịch vụ', 'Dịch vụ', 'Số lượng', 'Giá tiền'],
    ['E45.02.0001', 'Khám Vú (có hẹn).', 25, 690000]
  ]);
  const prevB = await prepareReportImport([fileB], state, cat1);
  commitImportState(state, prevB);
  state.revision++;

  const streamsDefault = partitionWorkspaceStreams(state);
  assert.equal(streamsDefault.serviceFileGroups.length, 2);
  assert.equal(streamsDefault.chosenServiceFile.fileName, 'tuan_1_new.xlsx');
  const aggB = aggregate(validate(streamsDefault.serviceRows, cat1).valid, cat1, '2026-11-16', '2026-11-22');
  assert.equal(aggB.qty, 25);
  assert.equal(aggB.gross, 25 * 690000); // Zero snowballing!

  // Selecting File A explicitly shows ONLY File A (10 units)
  const fileAGroup = streamsDefault.serviceFileGroups.find(g => g.fileName === 'tuan_1_old.xlsx');
  const streamsA = partitionWorkspaceStreams(state, {activeServiceFileKey: fileAGroup.key});
  const aggA = aggregate(validate(streamsA.serviceRows, cat1).valid, cat1, '2026-11-16', '2026-11-22');
  assert.equal(aggA.qty, 10);
  assert.equal(aggA.gross, 10 * 690000);

  // 3. Upload File C (datakhoa.csv — Phần 2)
  const dkCsv = [
    'Thời gian,DT ngoại trú,DT nội trú,DT SKTQ,DT Upsale,DT CK khác,Chỉ tiêu,TB 6 tháng đầu năm',
    '16/11-21/11,256205542,152964503,193680000,30572000,40924000,768990641,585951547'
  ].join('\n');
  const fileC = makeCsvFile('datakhoa.csv', dkCsv);
  const prevC = await prepareReportImport([fileC], state, cat1);
  const dirC = detectPreviewDirection(prevC);
  assert.equal(dirC.stream, STREAM_DEPT_SUMMARY);
  commitImportState(state, prevC);
  state.revision++;

  // Physical partition check: Phần 1 still has 2 rows, Phần 2 has 5 rows
  assert.equal(state.rows.length, 2);
  assert.equal(state.deptSummary.rows.length, 5);

  // 4. Delete old file 'tuan_1_old.xlsx' from Phần 1 AND verify Python backend workspace_rules accepts the deletion!
  const beforeDelete = structuredClone(state);
  removeUploadedFile(state, {partition: STREAM_SERVICE_DETAIL, hash: fileAGroup.hash, fileName: fileAGroup.fileName});

  assert.equal(state.rows.length, 1);
  assert.equal(state.rows[0].source_file, 'tuan_1_new.xlsx');
  assert.equal(state.deptSummary.rows.length, 5); // Phần 2 completely untouched!

  // Verify Python backend workspace_rules.validate_transition accepts deleting old files for admin/editor,
  // and rejects tampering of surviving rows.
  const pyCheck = spawnSync(
    'python',
    [
      '-c',
      [
        'import json, sys',
        'sys.path.insert(0, "backend/python")',
        'from workspace_rules import transition, TransitionError',
        'payload = json.loads(sys.stdin.read())',
        'cur = payload["before"]',
        'nxt = payload["after"]',
        'cat = payload["catalog"]',
        'res = transition(cur, nxt, {"username": "editor1", "role": "editor"}, cat, cur["revision"])',
        'assert len(res["state"]["rows"]) == 1',
        'tampered = json.loads(json.dumps(nxt))',
        'tampered["rows"][0]["completed_gross_vnd"] = 999',
        'rejected = False',
        'try:',
        '    transition(cur, tampered, {"username": "editor1", "role": "editor"}, cat, cur["revision"])',
        'except TransitionError:',
        '    rejected = True',
        'assert rejected, "Tampered surviving row must be rejected"',
        'print("OK")'
      ].join('\n')
    ],
    {input: JSON.stringify({before: beforeDelete, after: state, catalog: baseCatalog}), encoding: 'utf8'}
  );
  assert.equal(pyCheck.status, 0, pyCheck.stderr);
  assert.equal(pyCheck.stdout.trim(), 'OK');

  // 5. Re-uploading 'tuan_1_old.xlsx' works cleanly after deletion because its SHA-256 hash was freed!
  state.revision++;
  const prevReupload = await prepareReportImport([fileA], state, cat1);
  assert.equal(prevReupload.files.length, 1);
  assert.equal(prevReupload.rows.length, 1);

  // 6. Test replaceOldFiles: true in Phần 2 wipes old datakhoa files while keeping Phần 1 intact!
  const dkCsv2 = [
    'Thời gian,DT ngoại trú,DT nội trú,DT SKTQ,DT Upsale,DT CK khác,Chỉ tiêu,TB 6 tháng đầu năm',
    '23/11-28/11,310000000,140000000,200000000,25000000,35000000,768990641,585951547'
  ].join('\n');
  const prevC2 = await prepareReportImport([makeCsvFile('datakhoa_tuan_moi.csv', dkCsv2)], state, cat1);
  commitImportState(state, prevC2, undefined, {replaceOldFiles: true});
  assert.equal(state.rows.length, 1); // Phần 1 untouched!
  assert.equal(state.deptSummary.imports.length, 1);
  assert.equal(state.deptSummary.imports[0].file, 'datakhoa_tuan_moi.csv');
  const afterReplaceStreams = partitionWorkspaceStreams(state);
  assert.equal(afterReplaceStreams.deptKpiRecords.length, 1);
  assert.equal(afterReplaceStreams.deptKpiRecords[0].totalRevenue, 710000000);
});
