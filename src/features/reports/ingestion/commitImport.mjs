import {STREAM_DEPT_SUMMARY, STREAM_SERVICE_DETAIL, streamOfRow, streamOfImportFile} from '../domain/dualStream.mjs';

function ensureDeptSummary(state) {
  if (!state.deptSummary || typeof state.deptSummary !== 'object' || Array.isArray(state.deptSummary)) {
    state.deptSummary = {rows: [], imports: [], hashes: []};
  }
  state.deptSummary.rows = Array.isArray(state.deptSummary.rows) ? state.deptSummary.rows : [];
  state.deptSummary.imports = Array.isArray(state.deptSummary.imports) ? state.deptSummary.imports : [];
  state.deptSummary.hashes = Array.isArray(state.deptSummary.hashes) ? state.deptSummary.hashes : [];
  return state.deptSummary;
}

// Store into 2 physically separate partitions (Phần 1: state.rows/imports vs Phần 2: state.deptSummary)
// so the two file types NEVER collide or accumulate together. Supports optional replaceOldFiles.
export function commitImportState(state, preview, date = new Date().toLocaleString('vi-VN'), options = {}) {
  if (state.report || state.revision !== preview.baseRevision) {
    throw Error('Dữ liệu đã thay đổi hoặc báo cáo đã khóa. Kiểm tra file lại trước khi lưu.');
  }
  const replaceOldFiles = options?.replaceOldFiles === true;

  if (preview.discoveredServices?.length) {
    const before = structuredClone(state.serviceCalculation || null);
    state.serviceCalculation = state.serviceCalculation || {rates: {}, packageTypes: {}, serviceKinds: {}, routingExamples: []};
    state.serviceCalculation.packageTypes = state.serviceCalculation.packageTypes || {};
    state.serviceCalculation.serviceKinds = state.serviceCalculation.serviceKinds || {};
    const existing = state.serviceCalculation.additionalServices || [];
    const codes = new Set(existing.map(s => s.code));
    const rowPriceByCode = new Map();
    for (const r of preview.rows || []) {
      const c = String(r?.service_code || '').trim(), p = Number(r?.unit_price_vnd || 0);
      if (c && p > 0 && !c.startsWith('SYN-') && !c.startsWith('DK-') && !['NOI-TRU-VU', 'XN-MAU', 'CHI-DINH-KHAC'].includes(c)) {
        rowPriceByCode.set(c, Math.round(p));
      }
    }
    let priceBackfilled = false;
    const updatedExisting = existing.map(s => {
      if ((!s.price || s.price <= 0) && rowPriceByCode.has(s.code)) {
        priceBackfilled = true;
        return {...s, price: rowPriceByCode.get(s.code)};
      }
      return s;
    });
    const toAdd = (preview.discoveredServices || []).filter(s => s?.code && !codes.has(s.code));
    if (toAdd.length || priceBackfilled) {
      state.serviceCalculation.additionalServices = [
        ...updatedExisting,
        ...toAdd.map(({code, name, group, dept, price}) => ({code, name, group, dept, price: price || rowPriceByCode.get(code) || 0}))
      ];
      for (const item of toAdd) {
        if (item.kind && !state.serviceCalculation.serviceKinds[item.code]) {
          state.serviceCalculation.serviceKinds[item.code] = item.kind;
        }
      }
      state.calculationHistory ??= [];
      state.calculationHistory.unshift({
        time: new Date().toISOString(),
        actor: 'Nhập / đối soát',
        reason: toAdd.length ? `Bổ sung & ghi nhớ ${toAdd.length} mã dịch vụ từ file nhập lên.` : 'Cập nhật đơn giá ghi nhớ từ file nhập lên.',
        before,
        after: structuredClone(state.serviceCalculation)
      });
    }
  }

  const s1Rows = (preview.rows || []).filter(r => streamOfRow(r) === STREAM_SERVICE_DETAIL);
  const s2Rows = (preview.rows || []).filter(r => streamOfRow(r) === STREAM_DEPT_SUMMARY);
  const s1Files = (preview.files || []).filter(f => streamOfImportFile(f) === STREAM_SERVICE_DETAIL);
  const s2Files = (preview.files || []).filter(f => streamOfImportFile(f) === STREAM_DEPT_SUMMARY);
  const skippedEntries = (preview.skippedSheets || []).map(file => ({
    name: file.file + ' · ' + file.sheet,
    count: 0,
    reason: file.reason,
    status: 'CHUA_NHAP',
    date
  }));

  state.skippedDuplicates = (state.skippedDuplicates || 0) + (preview.duplicateCount || 0);

  // Partition 1: Service Detail (state.rows / state.imports / state.hashes)
  if (s1Rows.length || s1Files.length || (!s2Files.length && skippedEntries.length)) {
    if (replaceOldFiles && (s1Rows.length || s1Files.length)) {
      state.rows = [];
      state.excluded = [];
      state.imports = [];
      state.hashes = [];
    }
    state.rows.push(...s1Rows);
    const s1HashSet = new Set(s1Files.map(f => f.hash).filter(Boolean));
    for (const h of s1HashSet) {
      if (!state.hashes.includes(h)) state.hashes.push(h);
    }
    state.imports.unshift(
      ...s1Files.map(file => ({...structuredClone(file), name: file.file, date})),
      ...(!s2Files.length ? skippedEntries : [])
    );
  }

  // Partition 2: Department 5-Source Summary / datakhoa (state.deptSummary)
  if (s2Rows.length || s2Files.length) {
    const ds = ensureDeptSummary(state);
    if (replaceOldFiles) {
      ds.rows = [];
      ds.imports = [];
      ds.hashes = [];
    }
    ds.rows.push(...s2Rows);
    const s2HashSet = new Set(s2Files.map(f => f.hash).filter(Boolean));
    for (const h of s2HashSet) {
      if (!ds.hashes.includes(h)) ds.hashes.push(h);
    }
    ds.imports.unshift(
      ...s2Files.map(file => ({...structuredClone(file), name: file.file, date})),
      ...(s1Files.length ? [] : skippedEntries)
    );
  }

  return state;
}

/**
 * Deletes a previously uploaded file (by hash or fileName) from Partition 1 or Partition 2,
 * remapping excluded indices safely and freeing its SHA-256 hash so a new/replacement file can be uploaded cleanly.
 */
export function removeUploadedFile(state, {partition, hash, fileName} = {}) {
  if (state.report) {
    throw Error('Báo cáo đang ở trạng thái chốt khóa. Hãy bỏ bản nháp hoặc mở kỳ mới trước khi xóa file nguồn.');
  }
  const matchRow = r => (hash ? (r?.source_file_hash === hash || r?.file_hash === hash) : false) || (fileName && !hash ? r?.source_file === fileName : false);
  const matchImp = f => (hash ? f?.hash === hash : false) || (fileName && !hash ? (f?.file === fileName || f?.name === fileName) : false);

  if (partition === STREAM_DEPT_SUMMARY) {
    const ds = ensureDeptSummary(state);
    ds.rows = ds.rows.filter(r => !matchRow(r));
    ds.imports = ds.imports.filter(f => !matchImp(f));
    const remainingHashes = new Set([
      ...ds.rows.map(r => r?.source_file_hash).filter(Boolean),
      ...ds.imports.map(f => f?.hash).filter(Boolean)
    ]);
    ds.hashes = ds.hashes.filter(h => h !== hash && remainingHashes.has(h));
    // Also clean legacy mixed rows if any existed before 2-partition upgrade
    if (state.rows.some(r => streamOfRow(r) === STREAM_DEPT_SUMMARY && matchRow(r))) {
      removeFromPartition1(state, r => streamOfRow(r) === STREAM_DEPT_SUMMARY && matchRow(r), f => streamOfImportFile(f) === STREAM_DEPT_SUMMARY && matchImp(f), hash);
    }
    return state;
  }

  removeFromPartition1(state, matchRow, matchImp, hash);
  return state;
}

function removeFromPartition1(state, matchRow, matchImp, removedHash) {
  const oldExcluded = new Set(state.excluded || []);
  const nextRows = [];
  const nextExcluded = [];
  state.rows.forEach((row, oldIdx) => {
    if (matchRow(row)) return;
    const newIdx = nextRows.length;
    nextRows.push(row);
    if (oldExcluded.has(oldIdx)) nextExcluded.push(newIdx);
  });
  state.rows = nextRows;
  state.excluded = nextExcluded;
  state.imports = (state.imports || []).filter(f => !matchImp(f));
  const remainingHashes = new Set([
    ...state.rows.map(r => r?.source_file_hash || r?.file_hash).filter(Boolean),
    ...state.imports.map(f => f?.hash).filter(Boolean)
  ]);
  state.hashes = (state.hashes || []).filter(h => h !== removedHash && remainingHashes.has(h));
}
