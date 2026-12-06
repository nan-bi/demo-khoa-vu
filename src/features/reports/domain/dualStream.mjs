import {buildImportStages} from '../ingestion/importStages.mjs';
import {businessDate} from '../../../shared/dataRules.mjs';

export const STREAM_SERVICE_DETAIL = 'SERVICE_DETAIL';
export const STREAM_DEPT_SUMMARY = 'DEPT_SUMMARY';

export const STREAM_META = {
  [STREAM_SERVICE_DETAIL]: {
    id: STREAM_SERVICE_DETAIL,
    partitionLabel: 'Phần 1 · Kho Chi tiết Dịch vụ',
    roleBadge: 'Vai trò 1 · Bác sĩ & Điều phối chuyên môn',
    title: 'Phần 1: Bảng Chi tiết Dịch vụ & Vận hành (Bảng số liệu / HIS / OCR)',
    formulaSummary: 'Tính theo từng dịch vụ (Bottom-Up): Số lượng × Đơn giá chuẩn + KSKTQ (Khu vực Một & Hai) + Nội trú (Tổng − Dược − VTTH) + XN máu + Chỉ định khác + CK khác.'
  },
  [STREAM_DEPT_SUMMARY]: {
    id: STREAM_DEPT_SUMMARY,
    partitionLabel: 'Phần 2 · Kho Quản trị Nguồn DT (datakhoa)',
    roleBadge: 'Vai trò 2 · Quản trị Khoa & Kế hoạch',
    title: 'Phần 2: Bảng Tổng hợp 5 Nguồn Doanh thu, Chỉ tiêu & Tăng trưởng (datakhoa)',
    formulaSummary: 'Tính theo 5 nguồn độc lập (Top-Down): Tổng DT = DT Ngoại trú + DT Nội trú + DT SKTQ + DT Upsale + DT CK khác · % Chỉ tiêu = Tổng DT / Chỉ tiêu · % TB 6T = Tổng DT / TB 6 tháng đầu năm.'
  }
};

export const SOURCE_BUCKETS = [
  {key: 'dtNgoaiTru', code: 'DK-NGOAI-TRU', label: 'DT Ngoại trú Khu vực Một', color: '#74445b'},
  {key: 'dtSktq', code: 'DK-SKTQ', label: 'DT Khám SKTQ', color: '#2b6cb0'},
  {key: 'dtNoiTru', code: 'DK-NOI-TRU', label: 'DT Nội trú Khoa Một', color: '#2f855a'},
  {key: 'dtCkKhac', code: 'DK-CK-KHAC', label: 'DT Chuyên khoa khác', color: '#b7791f'},
  {key: 'dtUpsale', code: 'DK-UPSALE', label: 'DT UpSale KSKTQ', color: '#9b2c2c'}
];

export function streamOfRow(row) {
  if (!row || typeof row !== 'object') return STREAM_SERVICE_DETAIL;
  if ([STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY].includes(row.source_stream)) return row.source_stream;
  const oid = String(row.order_id || '');
  const code = String(row.service_code || '');
  const sheet = String(row.source_sheet || '');
  if (oid.startsWith('LOCAL-DK-') || code.startsWith('DK-') || sheet.startsWith('DATAKHOA_')) {
    return STREAM_DEPT_SUMMARY;
  }
  return STREAM_SERVICE_DETAIL;
}

export function streamOfImportFile(imp) {
  if (!imp || typeof imp !== 'object') return STREAM_SERVICE_DETAIL;
  if ([STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY].includes(imp.targetStream)) return imp.targetStream;
  if (imp.schema === 'DEPT_KPI_SUMMARY') return STREAM_DEPT_SUMMARY;
  const sheets = imp.serviceSheets || [];
  if (sheets.some(s => String(s || '').startsWith('DATAKHOA_'))) return STREAM_DEPT_SUMMARY;
  if ((imp.referenceTables || []).some(t => t?.category === 'DEPT_KPI_SUMMARY')) return STREAM_DEPT_SUMMARY;
  return STREAM_SERVICE_DETAIL;
}

export function detectPreviewDirection(preview) {
  if (!preview) return null;
  if ([STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY].includes(preview.targetStream)) {
    const part=preview.targetStream===STREAM_DEPT_SUMMARY?'Phần 2 · Quản trị khoa':'Phần 1 · Chi tiết dịch vụ';
    return {stream:preview.targetStream,badge:`Nơi lưu khi xác nhận: ${part}`,description:'Có thể đổi kho nhận của từng file trước khi xác nhận.'};
  }
  const allFiles = [...(preview.files || []), ...(preview.skippedFiles || [])];
  const hasS1 = (preview.rows || []).some(r => streamOfRow(r) === STREAM_SERVICE_DETAIL)
    || allFiles.some(f => streamOfImportFile(f) === STREAM_SERVICE_DETAIL && (f.count > 0 || (f.referenceTables || []).length > 0));
  const hasS2 = (preview.rows || []).some(r => streamOfRow(r) === STREAM_DEPT_SUMMARY)
    || allFiles.some(f => streamOfImportFile(f) === STREAM_DEPT_SUMMARY);
  if (hasS2 && !hasS1) {
    return {
      stream: STREAM_DEPT_SUMMARY,
      badge: 'Tự động nhận diện → PHẦN 2: Quản trị Nguồn Doanh thu & Chỉ tiêu (datakhoa)',
      description: 'File có cấu trúc 5 nguồn doanh thu & chỉ tiêu theo kỳ. Hệ thống sẽ lưu riêng vào Phần 2 (tách biệt hoàn toàn với Phần 1, không cộng dồn) và mở ngay Dashboard Biểu đồ So sánh Chỉ tiêu, Tăng trưởng Tuần/Tháng & Nguồn thu chủ lực.'
    };
  }
  if (hasS1 && !hasS2) {
    return {
      stream: STREAM_SERVICE_DETAIL,
      badge: 'Tự động nhận diện → PHẦN 1: Chi tiết Dịch vụ & Chuyên môn (Bảng số liệu / HIS / OCR)',
      description: 'File có danh sách mã/tên dịch vụ, số lượng hoặc bảng tuần 7 mục. Hệ thống sẽ lưu riêng vào Phần 1 (tách biệt hoàn toàn với Phần 2, không cộng dồn) và mở ngay Dashboard Chi tiết Dịch vụ & Phân bổ Khoa.'
    };
  }
  return {
    stream: hasS2 ? STREAM_DEPT_SUMMARY : STREAM_SERVICE_DETAIL,
    badge: 'Tự động nhận diện → Tách tự động vào cả Phần 1 & Phần 2 riêng biệt',
    description: 'Lô file gồm cả 2 định dạng: hệ thống sẽ tự chia từng file vào đúng Phần 1 và Phần 2 riêng rẽ, tuyệt đối không gộp chung.'
  };
}

function buildFileGroups(rows = [], imports = []) {
  const byHash = new Map();
  // Register from imports first (newest first in imports array)
  for (const imp of imports) {
    if (!imp?.hash && !imp?.file && !imp?.name) continue;
    const key = imp.hash || imp.file || imp.name;
    if (!byHash.has(key)) {
      byHash.set(key, {
        key,
        hash: imp.hash || null,
        fileName: imp.file || imp.name || 'File đã tải',
        date: imp.date || '',
        rowCount: 0,
        dates: new Set(),
        referenceCount: (imp.referenceTables || []).reduce((s, t) => s + (t.rows?.length || 0), 0)
      });
    }
  }
  // Count actual surviving rows (rows array is oldest -> newest, so reverse gives newest order if not in imports)
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const key = r?.source_file_hash || r?.file_hash || r?.source_file || 'current';
    if (!byHash.has(key)) {
      byHash.set(key, {
        key,
        hash: r?.source_file_hash || r?.file_hash || null,
        fileName: r?.source_file || 'Nguồn hiện tại',
        date: '',
        rowCount: 0,
        dates: new Set(),
        referenceCount: 0
      });
    }
    const g = byHash.get(key);
    g.rowCount++;
    const d1 = businessDate(r?.ordered_at);
    const d2 = businessDate(r?.completed_at);
    if (d1) g.dates.add(d1);
    if (d2) g.dates.add(d2);
  }
  return [...byHash.values()]
    .filter(g => g.rowCount > 0 || g.referenceCount > 0)
    .map(g => {
      const sorted = [...g.dates].sort();
      return {
        ...g,
        from: sorted[0] || null,
        to: sorted.at(-1) || sorted[0] || null
      };
    });
}

/**
 * Reads from the 2 physically separate workspace partitions (state.rows vs state.deptSummary)
 * AND isolates calculations to ONLY ONE selected file per partition (zero "tích tiểu thành đại"!).
 */
export function partitionWorkspaceStreams(state = {}, {activeServiceFileKey = null, activeDeptFileKey = null} = {}) {
  const excludedSet = new Set(state.excluded || []);
  const p1AllRows = [];
  const legacyDeptRows = [];

  (state.rows || []).forEach((row, idx) => {
    if (excludedSet.has(idx)) return;
    if (streamOfRow(row) === STREAM_DEPT_SUMMARY) {
      legacyDeptRows.push(row);
    } else {
      p1AllRows.push(row);
    }
  });

  const ds = state.deptSummary || {rows: [], imports: [], hashes: []};
  const p2AllRows = [...(ds.rows || []), ...legacyDeptRows];

  const stream1Imports = (state.imports || []).filter(f => streamOfImportFile(f) === STREAM_SERVICE_DETAIL && (f.count > 0 || (f.referenceTables || []).length > 0));
  const stream2Imports = [
    ...(ds.imports || []),
    ...(state.imports || []).filter(f => streamOfImportFile(f) === STREAM_DEPT_SUMMARY)
  ];

  const serviceFileGroups = buildFileGroups(p1AllRows, stream1Imports);
  const deptFileGroups = buildFileGroups(p2AllRows, stream2Imports);

  // Strict single-file isolation: NEVER sum two separate uploaded files together!
  const chosenServiceFile = serviceFileGroups.find(g => g.key === activeServiceFileKey) || serviceFileGroups.find(g => g.rowCount > 0) || serviceFileGroups[0] || null;
  const chosenDeptFile = deptFileGroups.find(g => g.key === activeDeptFileKey) || deptFileGroups[0] || null;

  const matchesFileGroup = (row, group) => {
    if (!group) return false;
    const rKey = row?.source_file_hash || row?.file_hash || row?.source_file || 'current';
    return rKey === group.key;
  };

  const activeServiceRows = chosenServiceFile ? p1AllRows.filter(r => matchesFileGroup(r, chosenServiceFile)) : [];
  const serviceStages = buildImportStages(activeServiceRows, []);

  const scopedDeptRows = chosenDeptFile ? p2AllRows.filter(r => matchesFileGroup(r, chosenDeptFile)) : [];
  // Deduplicate periods inside the chosen dept file if same period appeared twice
  const periodVisitWinner = new Map();
  scopedDeptRows.forEach((row, idx) => {
    if (!String(row.service_code||'').startsWith('DK-')) return;
    const startD = businessDate(row.ordered_at) || String(row.ordered_at || '').slice(0, 10);
    const endD = businessDate(row.completed_at) || String(row.completed_at || '').slice(0, 10);
    periodVisitWinner.set(`${startD}__${endD}`, row.visit_id);
  });
  const activeDeptRows = scopedDeptRows.filter(row => {
    if (!String(row.service_code||'').startsWith('DK-')) return true;
    const startD = businessDate(row.ordered_at) || String(row.ordered_at || '').slice(0, 10);
    const endD = businessDate(row.completed_at) || String(row.completed_at || '').slice(0, 10);
    return periodVisitWinner.get(`${startD}__${endD}`) === row.visit_id;
  });

  // Build KPI records strictly for chosenDeptFile
  const kpiByPeriod = new Map();
  const matchingImports = chosenDeptFile
    ? stream2Imports.filter(imp => (imp.hash || imp.file || imp.name) === chosenDeptFile.key)
    : [];

  for (const imp of matchingImports) {
    for (const tbl of imp.referenceTables || []) {
      if (tbl?.category !== 'DEPT_KPI_SUMMARY') continue;
      for (const r of tbl.rows || []) {
        const from = String(r['Từ ngày'] || '').trim();
        const to = String(r['Đến ngày'] || '').trim();
        if (!from || !to) continue;
        const pKey = `${from}__${to}`;
        const dtNgoaiTru = Number(r['DT ngoại trú'] || 0);
        const dtNoiTru = Number(r['DT nội trú'] || 0);
        const dtSktq = Number(r['DT SKTQ'] || 0);
        const dtUpsale = Number(r['DT Upsale'] || 0);
        const dtCkKhac = Number(r['DT CK khác'] || 0);
        const sum5 = dtNgoaiTru + dtNoiTru + dtSktq + dtUpsale + dtCkKhac;
        const totalRevenue = sum5 > 0 ? sum5 : Number(r['Tổng doanh thu'] || 0);
        const target = Number(r['Chỉ tiêu'] || 768990641);
        const baseline6m = Number(r['TB 6 tháng đầu năm'] || 585951547);
        kpiByPeriod.set(pKey, {
          key: pKey,
          periodLabel: String(r['Thời gian'] || `${from} – ${to}`),
          from,
          to,
          granularity: r['Loại kỳ'] || 'week',
          sourceFile: tbl.file || imp.name || 'datakhoa.csv',
          dtNgoaiTru,
          dtNoiTru,
          dtSktq,
          dtUpsale,
          dtCkKhac,
          totalRevenue,
          target,
          baseline6m,
          pctTarget: target > 0 ? Number(((totalRevenue / target) * 100).toFixed(2)) : 0,
          pctBaseline6m: baseline6m > 0 ? Number(((totalRevenue / baseline6m) * 100).toFixed(2)) : 0
        });
      }
    }
  }

  for (const r of activeDeptRows) {
    if (!String(r.service_code||'').startsWith('DK-')) continue;
    const from = businessDate(r.ordered_at) || String(r.ordered_at || '').slice(0, 10);
    const to = businessDate(r.completed_at) || String(r.completed_at || '').slice(0, 10);
    const pKey = `${from}__${to}`;
    if (kpiByPeriod.has(pKey)) continue;
    const item = {
      key: pKey,
      periodLabel: `${from.slice(8, 10)}/${from.slice(5, 7)}-${to.slice(8, 10)}/${to.slice(5, 7)}`,
      from,
      to,
      granularity: 'week',
      sourceFile: r.source_file || 'datakhoa.csv',
      dtNgoaiTru: 0,
      dtNoiTru: 0,
      dtSktq: 0,
      dtUpsale: 0,
      dtCkKhac: 0,
      totalRevenue: 0,
      target: 768990641,
      baseline6m: 585951547
    };
    for (const sub of activeDeptRows.filter(x => String(x.service_code||'').startsWith('DK-') && (businessDate(x.ordered_at) || String(x.ordered_at || '').slice(0, 10)) === from && (businessDate(x.completed_at) || String(x.completed_at || '').slice(0, 10)) === to)) {
      const g = Number(sub.completed_gross_vnd || 0);
      if (sub.service_code === 'DK-NGOAI-TRU') item.dtNgoaiTru += g;
      else if (sub.service_code === 'DK-NOI-TRU') item.dtNoiTru += g;
      else if (sub.service_code === 'DK-SKTQ') item.dtSktq += g;
      else if (sub.service_code === 'DK-UPSALE') item.dtUpsale += g;
      else if (sub.service_code === 'DK-CK-KHAC') item.dtCkKhac += g;
      item.totalRevenue += g;
    }
    item.pctTarget = Number(((item.totalRevenue / item.target) * 100).toFixed(2));
    item.pctBaseline6m = Number(((item.totalRevenue / item.baseline6m) * 100).toFixed(2));
    kpiByPeriod.set(pKey, item);
  }

  const deptKpiRecords = [...kpiByPeriod.values()].sort((a, b) => a.from.localeCompare(b.from));
  deptKpiRecords.forEach((rec, i) => {
    const prev = i > 0 ? deptKpiRecords[i - 1] : null;
    rec.growthVsPrevPct = prev && prev.totalRevenue > 0
      ? Number((((rec.totalRevenue - prev.totalRevenue) / prev.totalRevenue) * 100).toFixed(2))
      : null;
  });

  return {
    serviceRows: activeServiceRows,
    allServiceRowsCount: p1AllRows.length,
    serviceStages,
    serviceFileGroups,
    chosenServiceFile,
    deptSummaryRows: activeDeptRows,
    allDeptRowsCount: p2AllRows.length,
    deptStages: buildImportStages(activeDeptRows, []),
    deptFileGroups,
    chosenDeptFile,
    deptKpiRecords,
    stream1Imports,
    stream2Imports
  };
}

export function aggregateDeptKpiByMonth(records = []) {
  const byMonth = new Map();
  for (const r of records) {
    const ym = String(r.to || r.from || '').slice(0, 7);
    if (!ym) continue;
    if (!byMonth.has(ym)) {
      const [yr, mo] = ym.split('-');
      byMonth.set(ym, {
        key: ym,
        periodLabel: `Tháng ${mo}/${yr}`,
        from: `${ym}-01`,
        to: `${ym}-31`,
        granularity: 'month',
        periodsCount: 0,
        dtNgoaiTru: 0,
        dtNoiTru: 0,
        dtSktq: 0,
        dtUpsale: 0,
        dtCkKhac: 0,
        totalRevenue: 0,
        target: 0,
        baseline6m: 0
      });
    }
    const m = byMonth.get(ym);
    m.periodsCount++;
    m.dtNgoaiTru += r.dtNgoaiTru;
    m.dtNoiTru += r.dtNoiTru;
    m.dtSktq += r.dtSktq;
    m.dtUpsale += r.dtUpsale;
    m.dtCkKhac += r.dtCkKhac;
    m.totalRevenue += r.totalRevenue;
    m.target += r.target;
    m.baseline6m += r.baseline6m;
  }
  const list = [...byMonth.values()].sort((a, b) => a.key.localeCompare(b.key));
  list.forEach((m, i) => {
    m.pctTarget = m.target > 0 ? Number(((m.totalRevenue / m.target) * 100).toFixed(2)) : 0;
    m.pctBaseline6m = m.baseline6m > 0 ? Number(((m.totalRevenue / m.baseline6m) * 100).toFixed(2)) : 0;
    const prev = i > 0 ? list[i - 1] : null;
    m.growthVsPrevPct = prev && prev.totalRevenue > 0
      ? Number((((m.totalRevenue - prev.totalRevenue) / prev.totalRevenue) * 100).toFixed(2))
      : null;
  });
  return list;
}

export function rankRevenueSources(records = []) {
  const totals = {dtNgoaiTru: 0, dtSktq: 0, dtNoiTru: 0, dtCkKhac: 0, dtUpsale: 0};
  for (const r of records) {
    for (const k of Object.keys(totals)) totals[k] += Number(r[k] || 0);
  }
  const grand = Object.values(totals).reduce((s, v) => s + v, 0);
  return SOURCE_BUCKETS.map(b => ({
    ...b,
    amount: totals[b.key],
    sharePct: grand > 0 ? Number(((totals[b.key] / grand) * 100).toFixed(1)) : 0
  })).sort((a, b) => b.amount - a.amount);
}
