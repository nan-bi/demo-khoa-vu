"""Weekly multi-section spreadsheet extractor and date range resolver."""
import hashlib
import re
from datetime import datetime, timedelta, timezone

from price_memory import (build_dynamic_lookup, header_key, infer_service_group,
                          lookup_fixed_service)
from weekly_sections import (extract_dept_summary_stream, extract_sub_sections,
                             finite_num, is_total_label, parse_sheet_week_range)


def resolve_sheet_week_range(sheet_name, filename, rows_in, cols):
    span = parse_sheet_week_range(sheet_name, filename)
    if span:
        return span
    single_dates = []
    for rec in rows_in[:260]:
        for c in cols[:8]:
            v = rec.get(c)
            if v is None:
                continue
            s = str(v).strip()
            if not s:
                continue
            sp = parse_sheet_week_range(s, filename)
            if sp:
                return sp
            iso_m = re.match(r'^(20\d{2})-(\d{2})-(\d{2})', s)
            if iso_m:
                try:
                    single_dates.append(datetime(int(iso_m.group(1)), int(iso_m.group(2)), int(iso_m.group(3))))
                except ValueError:
                    pass
            dm_m = re.fullmatch(r'(\d{1,2})/(\d{1,2})/(20\d{2})', s)
            if dm_m:
                try:
                    single_dates.append(datetime(int(dm_m.group(3)), int(dm_m.group(2)), int(dm_m.group(1))))
                except ValueError:
                    pass
    if single_dates:
        anchor = min(single_dates)
        mon = anchor - timedelta(days=anchor.weekday())
        sat = mon + timedelta(days=5)
        return mon.strftime('%Y-%m-%d'), sat.strftime('%Y-%m-%d')
    now_vn = datetime.now(timezone.utc) + timedelta(hours=7)
    mon = now_vn - timedelta(days=now_vn.weekday())
    sat = mon + timedelta(days=5)
    return mon.strftime('%Y-%m-%d'), sat.strftime('%Y-%m-%d')


def extract_weekly_summary_rows(table, filename, sheet_name, digest, ingested_at, known_services=None, state=None, catalog=None):
    dyn_lookup = build_dynamic_lookup(known_services, state=state, catalog=catalog)
    dyn_by_code, dyn_by_norm, _dyn_by_name = dyn_lookup
    cols = table['columns']
    keys = [header_key(c) for c in cols]
    if any(k in {'patient id', 'ma benh nhan', 'ma bn', 'visit id', 'ma luot'} for k in keys):
        return None
    qty_col = next((c for c, k in zip(cols, keys) if k in {'so luong', 'sl', 'quantity'}), None)
    price_col = next((c for c, k in zip(cols, keys) if k in {'gia tien', 'don gia', 'don gia vnd'}), None)
    amt_col = next((c for c, k in zip(cols, keys) if k in {'thanh tien', 'doanh thu'}), None)
    has_service_header = any(k in {'dich vu', 'ma dich vu', 'ten dich vu', 'ma dv', 'ten dv'} for k in keys)
    cdha_idx = next((i for i, k in enumerate(keys) if 'bac si cdha' in k or 'cdha' in k), None)
    clin_idx = next((i for i, k in enumerate(keys) if 'bac si lam sang' in k or 'lam sang' in k), None)
    has_doctor_cols = cdha_idx is not None or clin_idx is not None
    if (not qty_col and not (has_service_header and has_doctor_cols)) or (not price_col and not amt_col and not has_service_header):
        return None

    rows_in = table['rows']
    source_rows = table['sourceRows']
    if not rows_in:
        return None

    week_start, week_end = resolve_sheet_week_range(sheet_name, filename, rows_in, cols)
    doctor_map = {}
    start_idx = 0
    if rows_in and (qty_col is None or rows_in[0].get(qty_col) is None) and has_doctor_cols:
        first_row = rows_in[0]
        first_vals_before_doc = [first_row.get(cols[i]) for i in range(min(cdha_idx if cdha_idx is not None else 999, clin_idx if clin_idx is not None else 999, len(cols)))]
        if not any(v is not None and str(v).strip() for v in first_vals_before_doc):
            for idx, col_name in enumerate(cols):
                if cdha_idx is not None and idx >= cdha_idx and (clin_idx is None or idx < clin_idx):
                    doc = str(first_row.get(col_name) or '').strip()
                    if doc and not doc.startswith('='):
                        doctor_map[idx] = ('cdha', doc)
                elif clin_idx is not None and clin_idx <= idx < clin_idx + 10:
                    doc = str(first_row.get(col_name) or '').strip()
                    if doc and not doc.startswith('='):
                        doctor_map[idx] = ('clin', doc)
            start_idx = 1

    has_qty_col = qty_col is not None
    first_doc_idx = min([i for i in (cdha_idx, clin_idx) if i is not None], default=len(cols))
    qty_idx = cols.index(qty_col) if has_qty_col else first_doc_idx
    price_idx = cols.index(price_col) if price_col else None
    amt_idx = cols.index(amt_col) if amt_col else None
    has_multi_section_layout = (
        qty_idx >= 2
        and header_key(cols[0]) in {'dich vu', 'stt'}
        and any(header_key(c) in {'ma dich vu', 'ten dich vu', 'dich vu'} for c in cols[1:qty_idx])
    )
    slug = re.sub(r'[^a-zA-Z0-9]+', '_', sheet_name).strip('_')[:24] or 'WEEK'

    def make_row(phys, s_code, s_name, qty_v, unit_p, gross_p, *, ord_dept='VU', perf_dept='VU', clin_str=None, cdha_str=None, salt='', section_tag='MAIN'):
        clean_code = re.sub(r'[\x00-\x1f\x7f]', '', str(s_code)).strip()[:120]
        clean_name = re.sub(r'[\x00-\x1f\x7f]', '', str(s_name)).strip()[:280]
        order_id = 'LOCAL-WK-' + hashlib.sha256(f'{digest}|{sheet_name}|{phys}|{clean_code}|{salt}'.encode('utf-8')).hexdigest()[:16]
        row_obj = {
            'order_id': order_id, 'patient_id': f'SUMMARY-{slug}-{phys}', 'visit_id': f'WK-{slug}-{phys}',
            'service_code': clean_code, 'service_name': clean_name, 'quantity': qty_v, 'completed_qty': qty_v,
            'unit_price_vnd': int(round(unit_p)), 'completed_gross_vnd': int(round(gross_p)), 'completed_net_vnd': None,
            'discount_known': 0, 'discount_vnd': None, 'price_mode': 'MUALE', 'package_id': None, 'package_allocation_vnd': None,
            'ordered_at': f'{week_start}T08:00:00+07:00', 'completed_at': f'{week_end}T17:00:00+07:00',
            'status': 'HOANTHANH', 'in_snapshot': 1, 'ordering_dept': ord_dept, 'performing_dept': perf_dept,
            'clinical_doctor': clin_str, 'imaging_doctor': cdha_str, 'source_file': filename, 'source_sheet': sheet_name,
            'source_row': phys, 'source_file_hash': digest, 'ingested_at': ingested_at,
        }
        if section_tag in {'MAIN', 'UPSALE', 'KSKTQ', 'OTHER_DEPT'}:
            row_obj['weekly_dup_key'] = f'{digest}|{sheet_name}|{section_tag}|{clean_code}'
        return row_obj

    def row_doctor_counts(vals):
        cdha_docs, clin_docs = [], []
        cdha_sum, clin_sum = 0.0, 0.0
        for d_idx, (kind_doc, doc_name) in doctor_map.items():
            if d_idx >= len(vals):
                continue
            cnt = finite_num(vals[d_idx])
            if cnt is not None and cnt > 0:
                cnt_fmt = int(cnt) if cnt == int(cnt) else cnt
                if kind_doc == 'cdha':
                    cdha_docs.append(f'{doc_name}:{cnt_fmt}')
                    cdha_sum += cnt
                else:
                    clin_docs.append(f'{doc_name}:{cnt_fmt}')
                    clin_sum += cnt
        return cdha_docs, clin_docs, cdha_sum, clin_sum

    def extract_code_and_name(vals, limit_idx, section_tag='MAIN'):
        code, name = None, None
        candidates = []
        for idx in range(0, min(limit_idx, len(vals))):
            v = vals[idx]
            if v is None or isinstance(v, bool) or isinstance(v, datetime):
                continue
            if idx == 0 and finite_num(v) is not None and finite_num(v) == int(finite_num(v)) and 1 <= finite_num(v) <= 999:
                continue
            if isinstance(v, (int, float)):
                s_num = str(v).strip()
                if '.' in s_num and re.fullmatch(r'\d+\.\d+', s_num):
                    candidates.append(s_num)
                continue
            s = str(v).replace('\xa0', ' ').strip()
            if not s or re.fullmatch(r'\d+', s) or re.fullmatch(r'\d{1,2}/\d{1,2}(?:/\d{2,4})?', s):
                continue
            candidates.append(s)
        for s in candidates:
            if code is None and (s in dyn_by_code or s.upper() in dyn_by_norm or re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{2,30}', s)):
                code = s
            elif name is None:
                name = s
        if code and not name and not (code in dyn_by_code or re.match(r'^[A-Z0-9]{1,4}\.\d', code)):
            name, code = code, None
        fixed = lookup_fixed_service(code, name, section_tag, dyn_lookup)
        if fixed:
            code = fixed['code']
            if not name or header_key(name) == header_key(code):
                name = fixed['name']
        return code, name, fixed

    section_rows = {
        'MAIN': [], 'OTHER_ORDER': [], 'BLOOD_TEST': [], 'UPSALE': [],
        'KSKTQ': [], 'INPATIENT': [], 'OTHER_DEPT': [],
    }
    section = 'MAIN'
    for r_i in range(start_idx, len(rows_in)):
        rec = rows_in[r_i]
        phys = source_rows[r_i]
        vals = [rec.get(c) for c in cols]
        if has_multi_section_layout:
            k0 = header_key(vals[0]) if len(vals) > 0 else ''
            k1 = header_key(vals[1]) if len(vals) > 1 else ''
            k2 = header_key(vals[2]) if len(vals) > 2 else ''
            if k0 in {'truc noi tru', 'ngay truc', 'su co', 'benh nhan theo doi', 'dao tao'} or k0.startswith('lich lam viec') or k0.startswith('lich truc trua') or k0.startswith('lich kham sktq'):
                break
            if k1 in {'link report', 'link bcgb'} or k0 in {'link report', 'link bcgb'}:
                continue
            if k0 == 'chi dinh khac':
                section = 'OTHER_ORDER'
                continue
            if k0 == 'xet nghiem mau':
                section = 'BLOOD_TEST'
                continue
            if k0 == 'upsale ksktq' or k1 == 'chi dinh upsale':
                section = 'UPSALE'
                if k0 == 'upsale ksktq':
                    continue
            if 'sieu am ksktq' in k0:
                section = 'KSKTQ'
                continue
            if k0 == 'noi tru' and not k1 and not k2:
                section = 'INPATIENT'
                continue
            if k0 == 'so luot kham bs ls' or k1 == 'so luot kham bs ls':
                section = 'DOCTOR_VISITS_SKIP'
                continue
            if k0 == 'ck khac' and not k1 and not k2:
                section = 'OTHER_DEPT'
                continue
            if k0 in {'chi tieu', 'doanh thu tb tuan 6 thang dau nam', 'phan tram so voi 6 thang dau nam', 'ty le'} or k1 in {'chi tieu', 'doanh thu tb tuan 6 thang dau nam', 'phan tram so voi 6 thang dau nam', 'ty le'}:
                section = 'SUMMARY_SKIP'
                continue
            if is_total_label(k0) or is_total_label(k1) or is_total_label(k2):
                continue
            if section in {'SUMMARY_SKIP', 'DOCTOR_VISITS_SKIP'}:
                continue
        else:
            if is_total_label(header_key(vals[0]) if vals else ''):
                continue
        if section in section_rows:
            section_rows[section].append((phys, vals))

    sub_extracted, upsale_qty_by_code, ck_khac_qty, ksktq_qty = extract_sub_sections(
        section_rows, qty_idx=qty_idx, price_idx=price_idx, amt_idx=amt_idx,
        dyn_lookup=dyn_lookup, make_row=make_row, row_doctor_counts=row_doctor_counts,
        extract_code_and_name=extract_code_and_name,
    )

    slut1_qty, slut2_qty = 0.0, 0.0
    for _phys, vals in section_rows['MAIN']:
        c_tmp, n_tmp, _ = extract_code_and_name(vals, qty_idx, 'MAIN')
        q_tmp = finite_num(vals[qty_idx]) if has_qty_col and qty_idx < len(vals) else None
        if q_tmp is None:
            _, _, _, cl_s = row_doctor_counts(vals)
            q_tmp = cl_s
        if q_tmp and q_tmp > 0:
            if c_tmp == 'SL.08.0240' or header_key(n_tmp or '') == 'slut 1':
                slut1_qty += q_tmp
            elif c_tmp == 'SL.08.0241' or header_key(n_tmp or '') == 'slut 2':
                slut2_qty += q_tmp

    is_stt_col0 = header_key(cols[0]) == 'stt'
    main_extracted = []
    for phys, vals in section_rows['MAIN']:
        if has_multi_section_layout and is_stt_col0:
            raw_c0 = vals[0] if vals else None
            if raw_c0 is not None and str(raw_c0).strip() != '':
                stt = finite_num(raw_c0)
                if stt is None or stt < 1 or stt > 9999 or stt != int(stt):
                    continue
        cdha_docs, clin_docs, cdha_sum, clin_sum = row_doctor_counts(vals)
        code, name, fixed = extract_code_and_name(vals, qty_idx, 'MAIN')
        if name and is_total_label(header_key(name)):
            continue
        code = code or (('DV-' + hashlib.sha256(name.encode('utf-8')).hexdigest()[:8].upper()) if name else None)
        if not code:
            continue
        name = name or code
        raw_q_cell = vals[qty_idx] if has_qty_col and qty_idx < len(vals) else None
        qty_val = finite_num(raw_q_cell)
        if raw_q_cell is not None and qty_val == 0:
            continue
        if (qty_val is None or qty_val <= 0) and raw_q_cell is None and (cdha_sum > 0 or clin_sum > 0):
            if cdha_sum > 0:
                deduct = upsale_qty_by_code.get(code, 0.0) + ck_khac_qty['BY_CODE'].get(code, 0.0)
                if code == 'FA.04.0027':
                    deduct = slut1_qty + slut2_qty + ksktq_qty['SA'] + ck_khac_qty['SA'] + upsale_qty_by_code.get('FA.04.0027', 0.0)
                elif code == 'FA.05.0055':
                    deduct = ksktq_qty['XQ2D'] + ck_khac_qty['XQ2D'] + upsale_qty_by_code.get('FA.05.0055', 0.0)
                elif code == 'FA.05.0098':
                    deduct = slut2_qty + ksktq_qty['XQ3D'] + ck_khac_qty['XQ3D'] + upsale_qty_by_code.get('FA.05.0098', 0.0)
                qty_val = max(0.0, cdha_sum - deduct)
            else:
                qty_val = clin_sum
        if qty_val is not None and qty_val >= 10000000:
            qty_val = 1.0
        if qty_val is None or qty_val <= 0 or qty_val > 100000:
            continue
        p_val = finite_num(vals[price_idx]) if price_idx is not None and price_idx < len(vals) else None
        a_val = finite_num(vals[amt_idx]) if amt_idx is not None and amt_idx < len(vals) else None
        if (p_val is None or p_val <= 0) and fixed and fixed.get('price', 0) > 0:
            p_val = float(fixed['price'])
        if p_val is not None and 0 <= p_val <= 10_000_000_000:
            unit_price = int(round(p_val))
            gross = int(round(qty_val * unit_price))
        elif a_val is not None and 0 <= a_val <= 9_000_000_000_000_000:
            unit_price = int(round(a_val / qty_val))
            gross = int(round(qty_val * unit_price))
        else:
            continue
        if unit_price > 10_000_000_000 or gross > 9_000_000_000_000_000:
            continue
        if cdha_docs and not clin_docs:
            perf_dept = 'CDHA'
        elif clin_docs:
            perf_dept = 'VU'
        elif fixed and fixed.get('dept'):
            perf_dept = fixed['dept']
        else:
            gk = infer_service_group(name, code)
            perf_dept = 'CDHA' if gk in {'Siêu âm vú', 'X-quang vú', 'MRI vú', 'Sinh thiết'} else ('GPB' if gk == 'Giải phẫu bệnh' else ('XETNGHIEM' if gk == 'Xét nghiệm' else 'VU'))
        main_extracted.append(make_row(phys, code, name, qty_val, unit_price, gross, ord_dept='VU', perf_dept=perf_dept, clin_str=', '.join(clin_docs) if clin_docs else None, cdha_str=', '.join(cdha_docs) if cdha_docs else None))

    extracted = main_extracted + sub_extracted
    extracted.sort(key=lambda r: r['source_row'])
    return extracted if extracted else None
