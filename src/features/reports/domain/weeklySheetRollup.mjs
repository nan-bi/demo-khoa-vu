import {sourceIdOfRow, weekBounds} from '../ingestion/importStages.mjs';

export function isMonthlyRange(range) {
  if (!Array.isArray(range) || !range[0] || !range[1]) return false;
  const m = /^(\d{4})-(\d{2})-01$/.exec(String(range[0]));
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const expectedEnd = `${m[1]}-${m[2]}-${String(lastDay).padStart(2, '0')}`;
  return String(range[1]) === expectedEnd;
}

export function summarizeWorkbookSheets(fileRows = [], stages = [], baseCodeSet = new Set()) {
  const bySource = new Map();
  for (const row of fileRows) {
    const sid = sourceIdOfRow(row);
    if (!bySource.has(sid)) bySource.set(sid, []);
    bySource.get(sid).push(row);
  }

  const latestDate = stages.map(stage => stage.from || '').sort().at(-1);
  return stages.map((stage, idx) => {
    const rows = stage.sourceIds.flatMap(sid => bySource.get(sid) || []);
    let qty = 0;
    let gross = 0;
    const codes = new Set();
    const addedServices = [];
    const seenAdded = new Set();

    for (const r of rows) {
      if (r?.status !== 'HOANTHANH') continue;
      const q = Number(r.completed_qty || 0);
      const g = Number(r.completed_gross_vnd || 0);
      if (q > 0) qty += q;
      if (g > 0) gross += g;
      const code = String(r.service_code || '').trim();
      if (code) {
        codes.add(code);
        if (baseCodeSet.size > 0 && !baseCodeSet.has(code) && !seenAdded.has(code)) {
          seenAdded.add(code);
          addedServices.push({code, name: r.service_name || code, gross: g, qty: q});
        }
      }
    }

    const anchorDate = stage.from || stage.to || null;
    const weekKey = anchorDate ? weekBounds(anchorDate).weekStart : `unscheduled-${idx}`;
    return {
      ...stage,
      isLatestWorkingWeek: Boolean(latestDate && stage.from === latestDate),
      weekKey,
      completedQty: Math.round(qty * 1e6) / 1e6,
      completedGross: Math.round(gross),
      activeServiceCount: codes.size,
      addedServices
    };
  });
}

export function resolveEffectiveSheetScope({
  fileRows = [],
  stages = [],
  activeStageId = null,
  dateRange = [],
  monthSelections = {},
  baseCodeSet = new Set()
} = {}) {
  const summaries = summarizeWorkbookSheets(fileRows, stages, baseCodeSet);
  const monthly = isMonthlyRange(dateRange);

  if (summaries.length === 0) {
    return {
      mode: monthly ? 'month' : 'week',
      summaries: [],
      chosenStage: null,
      scopedRows: fileRows,
      activeSheetNames: [],
      overlapGroups: [],
      unresolvedOverlaps: false
    };
  }

  if (!monthly) {
    const chosenStage =
      summaries.find(s => s.id === activeStageId && (!s.from || !dateRange[0] || (s.from <= dateRange[1] && (s.to || s.from) >= dateRange[0]))) ||
      summaries.find(s => s.from && s.to && s.from <= dateRange[1] && s.to >= dateRange[0]) ||
      summaries[0];
    const allowed = new Set(chosenStage.sourceIds);
    return {
      mode: 'week',
      summaries,
      chosenStage,
      scopedRows: summaries.length > 1 ? fileRows.filter(r => allowed.has(sourceIdOfRow(r))) : fileRows,
      activeSheetNames: chosenStage.sheetName ? [chosenStage.sheetName] : [],
      overlapGroups: [],
      unresolvedOverlaps: false
    };
  }

  const [mStart, mEnd] = dateRange;
  const monthStages = summaries.filter(s => !s.from || (s.from <= mEnd && (s.to || s.from) >= mStart));
  const byWeek = new Map();
  for (const s of monthStages) {
    if (!byWeek.has(s.weekKey)) byWeek.set(s.weekKey, []);
    byWeek.get(s.weekKey).push(s);
  }

  const includedSourceIds = new Set();
  const activeSheetNames = [];
  const overlapGroups = [];
  let unresolvedOverlaps = false;

  for (const [weekKey, group] of byWeek.entries()) {
    if (group.length === 1) {
      group[0].sourceIds.forEach(id => includedSourceIds.add(id));
      if (group[0].sheetName) activeSheetNames.push(group[0].sheetName);
      continue;
    }
    const sel = monthSelections?.[weekKey] || null;
    let resolved = false;
    if (sel?.mode === 'both' && Array.isArray(sel.stageIds) && sel.stageIds.length === group.length && group.every(st => sel.stageIds.includes(st.id))) {
      resolved = true;
      for (const st of group) {
        st.sourceIds.forEach(id => includedSourceIds.add(id));
        if (st.sheetName) activeSheetNames.push(st.sheetName);
      }
    } else if (sel?.mode === 'single' && sel.stageId) {
      const picked = group.find(st => st.id === sel.stageId);
      if (picked) {
        resolved = true;
        picked.sourceIds.forEach(id => includedSourceIds.add(id));
        if (picked.sheetName) activeSheetNames.push(picked.sheetName);
      }
    }
    if (!resolved) unresolvedOverlaps = true;
    overlapGroups.push({
      weekKey,
      weekLabel: group[0].dateLabel || weekKey,
      stages: group,
      selection: sel,
      resolved
    });
  }

  return {
    mode: 'month',
    summaries,
    chosenStage: null,
    scopedRows: fileRows.filter(r => includedSourceIds.has(sourceIdOfRow(r))),
    activeSheetNames,
    overlapGroups,
    unresolvedOverlaps
  };
}
