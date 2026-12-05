"""Stream 2 (ROLE 2): Department 5-source revenue, target & growth table (datakhoa.csv)."""
import calendar
import hashlib
import math
import re
from datetime import datetime
from pathlib import Path

from data_rules import number
from price_memory import header_key

MONTH_NAMES = {
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
    'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12,
}


def is_total_label(key_str):
    if not key_str:
        return False
    if key_str in {
        'tong sa', 'tong sa sktq', 'tong xq', 'tong xq sktq',
        'tong xq2d sktq', 'tong xq 2d sktq', 'tong xq3d sktq', 'tong xq 3d sktq', 'tong sieu am',
    }:
        return False
    return key_str == 'tong' or key_str.startswith('tong ')


def parse_sheet_week_range(sheet_name, filename):
    year_match = re.search(r'(20\d{2})', str(filename or '') + ' ' + str(sheet_name or ''))
    year = int(year_match.group(1)) if year_match else datetime.now().year
    for text in (str(sheet_name or '').strip(), str(filename or '').strip()):
        m = re.search(r'(\d{1,2})\s*[-–]\s*(\d{1,2})\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?![a-zA-Z])', text, re.I)
        if m:
            d1, d2, mon = int(m.group(1)), int(m.group(2)), MONTH_NAMES[m.group(3).lower()]
            try:
                return datetime(year, mon, d1).strftime('%Y-%m-%d'), datetime(year, mon, d2).strftime('%Y-%m-%d')
            except ValueError:
                pass
        m2 = re.search(r'(\d{1,2})[/.](\d{1,2})\s*[-–]\s*(\d{1,2})[/.](\d{1,2})(?:[/.](20\d{2}))?', text)
        if m2:
            d1, m1, d2, m2_num = int(m2.group(1)), int(m2.group(2)), int(m2.group(3)), int(m2.group(4))
            yr = int(m2.group(5)) if m2.group(5) else year
            try:
                return datetime(yr, m1, d1).strftime('%Y-%m-%d'), datetime(yr, m2_num, d2).strftime('%Y-%m-%d')
            except ValueError:
                pass
    return None


def _parse_vnd_cell(v):
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return int(round(v)) if math.isfinite(v) else None
    s = str(v).strip()
    if not s or '%' in s:
        return None
    s = re.sub(r'(?i)\b(vnd|vnđ|đ|dong)\b', '', s).strip()
    cleaned = re.sub(r'[.,\s_]', '', s)
    if re.fullmatch(r'[-+]?\d+', cleaned):
        val = int(cleaned)
        return val if abs(val) <= 9_000_000_000_000_000 else None
    n = number(s)
    return int(round(n)) if n is not None and math.isfinite(n) else None


def parse_datakhoa_period(raw_time, filename='', sheet_name=''):
    if raw_time is None:
        return None
    if isinstance(raw_time, datetime):
        d_str = raw_time.strftime('%Y-%m-%d')
        return d_str, d_str, raw_time.strftime('%d/%m/%Y'), 'day'
    text = str(raw_time).strip()
    if not text or len(text) > 80:
        return None
    tkey = header_key(text)
    if is_total_label(tkey) or 'muc dich' in tkey or 'm c ch' in tkey:
        return None
    year_match = re.search(r'(20\d{2})', f'{text} {filename} {sheet_name}')
    year = int(year_match.group(1)) if year_match else 2026
    m_range = re.search(r'(\d{1,2})[/.](\d{1,2})(?:[/.](20\d{2}))?\s*[-–→to]+\s*(\d{1,2})[/.](\d{1,2})(?:[/.](20\d{2}))?', text, re.I)
    if m_range:
        d1, m1 = int(m_range.group(1)), int(m_range.group(2))
        y1 = int(m_range.group(3)) if m_range.group(3) else year
        d2, m2 = int(m_range.group(4)), int(m_range.group(5))
        y2 = int(m_range.group(6)) if m_range.group(6) else (y1 + 1 if m2 < m1 else y1)
        try:
            return datetime(y1, m1, d1).strftime('%Y-%m-%d'), datetime(y2, m2, d2).strftime('%Y-%m-%d'), text, 'week'
        except ValueError:
            return None
    sp = parse_sheet_week_range(text, f'{filename} {sheet_name}')
    if sp:
        return sp[0], sp[1], text, 'week'
    m_mon1 = re.fullmatch(r'(?:th[aá?]+ng\s*|t\s*)?(\d{1,2})\s*[/-]\s*(20\d{2})', text, re.I)
    m_mon2 = re.fullmatch(r'(20\d{2})\s*[/-]\s*(\d{1,2})', text)
    m_mon3 = re.fullmatch(r'(?:th[aá?]+ng|t)\s*(\d{1,2})', text, re.I)
    if m_mon1 or m_mon2 or m_mon3:
        mon, yr = (int(m_mon1.group(1)), int(m_mon1.group(2))) if m_mon1 else ((int(m_mon2.group(2)), int(m_mon2.group(1))) if m_mon2 else (int(m_mon3.group(1)), year))
        if 1 <= mon <= 12:
            last_day = calendar.monthrange(yr, mon)[1]
            return f'{yr:04d}-{mon:02d}-01', f'{yr:04d}-{mon:02d}-{last_day:02d}', text, 'month'
    if re.fullmatch(r'(20\d{2})-(\d{2})-(\d{2})', text):
        return text, text, text, 'day'
    m_dm = re.fullmatch(r'(\d{1,2})[/.](\d{1,2})[/.](20\d{2})', text)
    if m_dm:
        try:
            dt_s = datetime(int(m_dm.group(3)), int(m_dm.group(2)), int(m_dm.group(1))).strftime('%Y-%m-%d')
            return dt_s, dt_s, text, 'day'
        except ValueError:
            return None
    return None


def extract_dept_summary_stream(table, filename, sheet_name, digest, ingested_at):
    cols = table['columns']
    keys = [header_key(c) for c in cols]
    if any(k in {'patient id', 'ma benh nhan', 'ma bn', 'visit id', 'ma luot', 'ma dich vu', 'ma dv', 'so luong', 'sl'} for k in keys):
        return None
    find_col = lambda pred: next((c for c, k in zip(cols, keys) if pred(k)), None)
    time_col = find_col(lambda k: k in {'thoi gian', 'th i gian', 'ky', 'ky bao cao', 'giai doan', 'tuan', 'thang'} or bool(re.search(r'\bth[a-z ]*i gian\b', k)))
    if not time_col:
        return None
    is_ratio_col = lambda k: 'so voi' in k or 'v i' in k or 'ty le' in k or bool(re.search(r'\bt\s+l\b', k))
    out_col = find_col(lambda k: not is_ratio_col(k) and ('ngoai tru' in k or bool(re.search(r'\bngo\s*i\s*tru\b', k))))
    inp_col = find_col(lambda k: not is_ratio_col(k) and ('noi tru' in k or bool(re.search(r'\bn\s*i\s*tru\b', k))))
    sktq_col = find_col(lambda k: not is_ratio_col(k) and ('sktq' in k or 'ksktq' in k))
    upsale_col = find_col(lambda k: not is_ratio_col(k) and 'upsale' in k)
    ck_col = find_col(lambda k: not is_ratio_col(k) and ('ck khac' in k or 'chuyen khoa khac' in k))
    tot_col = find_col(lambda k: not is_ratio_col(k) and ((('tong' in k or bool(re.search(r'\bt\s*ng\b', k))) and 'doanh thu' in k) or k in {'doanh thu thuc dat', 'tong doanh thu'}))
    target_col = find_col(lambda k: not is_ratio_col(k) and ('chi tieu' in k or bool(re.search(r'\bch\s*tieu\b', k))))
    base6m_col = find_col(lambda k: not is_ratio_col(k) and '6 thang' in k)
    if sum(c is not None for c in (out_col, inp_col, sktq_col, upsale_col, ck_col, tot_col)) < 2:
        return None

    extracted_rows, kpi_records, kpi_phys = [], [], []
    stream_sheet = 'DATAKHOA_SUMMARY' if sheet_name in ('Sheet1', '', None) else f'DATAKHOA_{sheet_name}'
    slug = re.sub(r'[^a-zA-Z0-9]+', '_', Path(filename).stem).strip('_')[:20] or 'DATAKHOA'
    for r_i, rec in enumerate(table['rows']):
        phys = table['sourceRows'][r_i]
        period_info = parse_datakhoa_period(rec.get(time_col), filename, sheet_name)
        if not period_info:
            continue
        start_d, end_d, raw_label, granularity = period_info
        dt_out = max(0, _parse_vnd_cell(rec.get(out_col)) or 0) if out_col else 0
        dt_inp = max(0, _parse_vnd_cell(rec.get(inp_col)) or 0) if inp_col else 0
        dt_sktq = max(0, _parse_vnd_cell(rec.get(sktq_col)) or 0) if sktq_col else 0
        dt_upsale = max(0, _parse_vnd_cell(rec.get(upsale_col)) or 0) if upsale_col else 0
        dt_ck = max(0, _parse_vnd_cell(rec.get(ck_col)) or 0) if ck_col else 0
        tot_cell = max(0, _parse_vnd_cell(rec.get(tot_col)) or 0) if tot_col else 0
        sum_five = dt_out + dt_inp + dt_sktq + dt_upsale + dt_ck
        total_rev = sum_five if sum_five > 0 else tot_cell
        if total_rev <= 0:
            continue
        target_val = _parse_vnd_cell(rec.get(target_col)) if target_col else None
        if not target_val or target_val <= 0:
            target_val = 768990641 * (4 if granularity == 'month' else 1)
        base6m_val = _parse_vnd_cell(rec.get(base6m_col)) if base6m_col else None
        if not base6m_val or base6m_val <= 0:
            base6m_val = 585951547 * (4 if granularity == 'month' else 1)
        components = [
            ('DK-NGOAI-TRU', 'Doanh thu Ngoại trú Khu vực Một (Luồng Quản trị Khoa)', dt_out, 'VU', 'VU'),
            ('DK-NOI-TRU', 'Doanh thu Nội trú Khoa Một (Luồng Quản trị Khoa)', dt_inp, 'VU', 'VU'),
            ('DK-SKTQ', 'Doanh thu Khám SKTQ (Luồng Quản trị Khoa)', dt_sktq, 'KSKTQ', 'CDHA'),
            ('DK-UPSALE', 'Doanh thu UpSale KSKTQ (Luồng Quản trị Khoa)', dt_upsale, 'VU', 'CDHA'),
            ('DK-CK-KHAC', 'Doanh thu Chuyên khoa khác (Luồng Quản trị Khoa)', dt_ck, 'VU', 'CDHA'),
        ] if sum_five > 0 else [('DK-TONG-HOP', 'Tổng doanh thu kỳ (Luồng Quản trị Khoa)', total_rev, 'VU', 'VU')]
        for s_code, s_name, amt, ord_d, perf_d in components:
            if amt <= 0 or amt > 10_000_000_000:
                continue
            order_id = 'LOCAL-DK-' + hashlib.sha256(f'{digest}|{stream_sheet}|{phys}|{s_code}'.encode('utf-8')).hexdigest()[:16]
            extracted_rows.append({
                'order_id': order_id, 'patient_id': f'DK-{slug}-{phys}', 'visit_id': f'DKV-{slug}-{phys}',
                'service_code': s_code, 'service_name': s_name, 'quantity': 1, 'completed_qty': 1,
                'unit_price_vnd': int(amt), 'completed_gross_vnd': int(amt), 'completed_net_vnd': None,
                'discount_known': 0, 'discount_vnd': None, 'price_mode': 'MUALE', 'package_id': None, 'package_allocation_vnd': None,
                'ordered_at': f'{start_d}T08:00:00+07:00', 'completed_at': f'{end_d}T17:00:00+07:00',
                'status': 'HOANTHANH', 'in_snapshot': 1, 'ordering_dept': ord_d, 'performing_dept': perf_d,
                'clinical_doctor': None, 'imaging_doctor': None, 'source_file': filename, 'source_sheet': stream_sheet,
                'source_row': phys, 'source_file_hash': digest, 'ingested_at': ingested_at,
            })
        kpi_records.append({
            'Thời gian': raw_label, 'Từ ngày': start_d, 'Đến ngày': end_d, 'Loại kỳ': granularity,
            'DT ngoại trú': int(dt_out), 'DT nội trú': int(dt_inp), 'DT SKTQ': int(dt_sktq),
            'DT Upsale': int(dt_upsale), 'DT CK khác': int(dt_ck), 'Tổng doanh thu': int(total_rev),
            'Chỉ tiêu': int(target_val), 'TB 6 tháng đầu năm': int(base6m_val),
            'Tỷ lệ % so với chỉ tiêu': round((total_rev / target_val) * 100, 2) if target_val > 0 else 0.0,
            'Tỷ lệ % so với TB 6 tháng đầu năm': round((total_rev / base6m_val) * 100, 2) if base6m_val > 0 else 0.0,
        })
        kpi_phys.append(phys)
    if not extracted_rows:
        return None
    return {
        'rows': extracted_rows, 'sheet': stream_sheet,
        'kpiTable': {
            'file': filename, 'sheet': stream_sheet, 'hash': digest, 'category': 'DEPT_KPI_SUMMARY',
            'label': 'Vai trò 2 · Bảng Quản trị Nguồn Doanh thu & Chỉ tiêu Khoa',
            'headerRow': table.get('headerRow', 1), 'columns': list(kpi_records[0].keys()),
            'rows': kpi_records, 'sourceRows': kpi_phys, 'missing': [],
            'reason': 'Đã nạp vào Luồng 2 (Vai trò Quản trị Khoa · Tách biệt, không cộng dồn với Luồng 1 Chi tiết Dịch vụ).',
        },
    }
