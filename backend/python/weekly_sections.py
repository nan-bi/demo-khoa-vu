"""Sub-table extractors for multi-section weekly spreadsheets."""
import hashlib
import math
from legacy_compatibility import LABELS as LEGACY_LABELS

from data_rules import number
from datakhoa_stream import (MONTH_NAMES, extract_dept_summary_stream,
                             is_total_label, parse_datakhoa_period,
                             parse_sheet_week_range)
from price_memory import header_key, infer_service_group, lookup_fixed_service


def finite_num(v):
    if isinstance(v, bool) or v is None:
        return None
    n = number(v)
    return n if n is not None and math.isfinite(n) else None


def extract_sub_sections(section_rows, *, qty_idx, price_idx, amt_idx, dyn_lookup, make_row, row_doctor_counts, extract_code_and_name):
    sub_extracted = []
    upsale_qty_by_code = {}
    ck_khac_qty = {'SA': 0.0, 'XQ2D': 0.0, 'XQ3D': 0.0, 'MRI': 0.0, 'BY_CODE': {}}
    ksktq_qty = {'SA': 0.0, 'XQ2D': 0.0, 'XQ3D': 0.0}

    cur_clin_doc = None
    known_clin_names = {'tiem', 'trang', 'thanh', 'nghia', 'hoa', 'trinh'}
    for phys, vals in section_rows['OTHER_ORDER']:
        k0 = header_key(vals[0]) if vals else ''
        k1 = header_key(vals[1]) if len(vals) > 1 else ''
        if k0 == 'ten bac si' or k1 in {'ma dich vu', 'ten dich vu'}:
            continue
        if k0 in known_clin_names:
            cur_clin_doc = str(vals[0]).strip()
        code, name, fixed = extract_code_and_name(vals[1:] if k0 in known_clin_names else vals, qty_idx - (1 if k0 in known_clin_names else 0), 'OTHER_ORDER')
        if name and header_key(name) in {'khong', 'khong co'}:
            continue
        q_raw = finite_num(vals[qty_idx]) if qty_idx < len(vals) else None
        q_val = 1.0 if (q_raw is not None and q_raw >= 100000) else q_raw
        p_val = finite_num(vals[price_idx]) if price_idx is not None and price_idx < len(vals) else None
        a_val = finite_num(vals[amt_idx]) if amt_idx is not None and amt_idx < len(vals) else None
        if isinstance(vals[price_idx] if price_idx is not None and price_idx < len(vals) else None, str) and str(vals[price_idx]).strip().startswith('*'):
            continue
        if (p_val is None or p_val <= 0) and fixed and fixed.get('price', 0) > 0:
            p_val = float(fixed['price'])
        has_money = (p_val is not None and p_val > 0) or (a_val is not None and a_val > 0)
        if q_val is not None and q_val == 0:
            continue
        if (q_val is None or q_val <= 0) and has_money and (code or name or (p_val and p_val >= 10000) or (a_val and a_val >= 10000)):
            q_val = 1.0
        if q_val is None or q_val <= 0 or q_val > 100000:
            continue
        if not code and not name:
            if not has_money:
                continue
            code, name = 'CHI-DINH-KHAC', f'Chỉ định khác ngoại trú Khu vực Một{f" · BS {cur_clin_doc}" if cur_clin_doc else ""}'
        elif not code:
            code = 'DV-' + hashlib.sha256(name.encode('utf-8')).hexdigest()[:8].upper()
        elif not name:
            name = code
        if p_val is not None and 0 < p_val <= 10_000_000_000:
            unit_p, gross_p = int(round(p_val)), int(round(q_val * int(round(p_val))))
        elif a_val is not None and 0 < a_val <= 9_000_000_000_000_000:
            unit_p = int(round(a_val / q_val))
            gross_p = int(round(q_val * unit_p))
        else:
            continue
        if unit_p > 10_000_000_000 or gross_p > 9_000_000_000_000_000:
            continue
        gk = infer_service_group(name, code)
        perf = 'GPB' if gk == 'Giải phẫu bệnh' else ('XETNGHIEM' if gk == 'Xét nghiệm' else (fixed['dept'] if fixed and fixed.get('dept') else ('VU' if gk == 'Dịch vụ khác' else 'CDHA')))
        sub_extracted.append(make_row(phys, code, name, q_val, unit_p, gross_p, ord_dept='VU', perf_dept=perf, clin_str=f'{cur_clin_doc}:{int(q_val) if q_val == int(q_val) else q_val}' if cur_clin_doc else None, section_tag='OTHER_ORDER'))

    bt_money_idx = price_idx if price_idx is not None else qty_idx
    for phys, vals in section_rows['BLOOD_TEST']:
        row_keys = [header_key(v) for v in vals[:7] if v is not None]
        if any(rk in {'tien', 'so tien', 'thanh tien'} for rk in row_keys) and any(rk in {'stt', 'pid'} for rk in row_keys):
            bt_money_idx = next((idx for idx, v in enumerate(vals[:8]) if header_key(v) in {'tien', 'so tien', 'thanh tien'}), bt_money_idx)
            continue
        if any(is_total_label(rk) for rk in row_keys):
            continue
        amt_bt = finite_num(vals[bt_money_idx]) if bt_money_idx is not None and bt_money_idx < len(vals) else None
        if amt_bt is not None and 0 < amt_bt <= 10_000_000_000:
            amt_int = int(round(amt_bt))
            sub_extracted.append(make_row(phys, 'XN-MAU', 'Xét nghiệm máu ngoại trú Khu vực Một', 1, amt_int, amt_int, ord_dept='VU', perf_dept='XETNGHIEM', section_tag='BLOOD_TEST'))

    up_qty_idx, up_price_idx, up_amt_idx = qty_idx, price_idx, amt_idx
    for phys, vals in section_rows['UPSALE']:
        row_keys = [header_key(v) for v in vals[:7] if v is not None]
        if any(rk in {'so luong', 'gia tien'} for rk in row_keys) and any(rk in {'stt', 'dich vu', 'chi dinh upsale', 'ma dich vu'} for rk in row_keys):
            for idx, v in enumerate(vals[:8]):
                hk = header_key(v)
                if hk in {'so luong', 'sl'}:
                    up_qty_idx = idx
                elif hk in {'gia tien', 'don gia'}:
                    up_price_idx = idx
                elif hk in {'thanh tien', 'doanh thu'}:
                    up_amt_idx = idx
            continue
        if any(is_total_label(rk) for rk in row_keys):
            continue
        cdha_docs, clin_docs, cdha_sum, clin_sum = row_doctor_counts(vals)
        raw_q_cell = vals[up_qty_idx] if up_qty_idx < len(vals) else None
        q_val = finite_num(raw_q_cell)
        if raw_q_cell is not None and q_val == 0:
            continue
        if (q_val is None or q_val <= 0) and raw_q_cell is None and (clin_sum > 0 or cdha_sum > 0):
            q_val = clin_sum if clin_sum > 0 else cdha_sum
        if q_val is None or q_val <= 0 or q_val > 100000:
            continue
        code, name, fixed = extract_code_and_name(vals, up_qty_idx, 'UPSALE')
        code = code or (('DV-' + hashlib.sha256(name.encode('utf-8')).hexdigest()[:8].upper()) if name else None)
        if not code:
            continue
        name = name or code
        p_val = finite_num(vals[up_price_idx]) if up_price_idx is not None and up_price_idx < len(vals) else None
        a_val = finite_num(vals[up_amt_idx]) if up_amt_idx is not None and up_amt_idx < len(vals) else None
        if (p_val is None or p_val <= 0) and fixed and fixed.get('price', 0) > 0:
            p_val = float(fixed['price'])
        if p_val is not None and 0 < p_val <= 10_000_000_000:
            unit_p, gross_p = int(round(p_val)), int(round(q_val * int(round(p_val))))
        elif a_val is not None and 0 < a_val <= 9_000_000_000_000_000:
            unit_p = int(round(a_val / q_val))
            gross_p = int(round(q_val * unit_p))
        else:
            continue
        if unit_p > 10_000_000_000 or gross_p > 9_000_000_000_000_000:
            continue
        upsale_qty_by_code[code] = upsale_qty_by_code.get(code, 0.0) + q_val
        disp_name = name if 'upsale' in header_key(name) else f'{name} · Upsale KSKTQ'
        sub_extracted.append(make_row(phys, code, disp_name, q_val, unit_p, gross_p, ord_dept='VU', perf_dept=(fixed['dept'] if fixed and fixed.get('dept') else 'CDHA'), clin_str=', '.join(clin_docs) if clin_docs else None, cdha_str=', '.join(cdha_docs) if cdha_docs else None, salt='UPSALE', section_tag='UPSALE'))

    sa_floor_idx = xq2d_floor_idx = xq3d_floor_idx = floor_anchor_phys = None
    floor_sa = floor_xq2d = floor_xq3d = 0.0
    seen_ksktq_summary = {'SA': False, 'XQ2D': False, 'XQ3D': False}
    for phys, vals in section_rows['KSKTQ']:
        k0 = header_key(vals[0]) if vals else ''
        row_hks = [header_key(v) for v in vals[:12]]
        if any('tong sieu am' in hk for hk in row_hks):
            for idx, hk in enumerate(row_hks):
                if 'tong sieu am' in hk:
                    sa_floor_idx = idx
                elif 'tong xq3d' in hk or 'tong xq 3d' in hk:
                    xq3d_floor_idx = idx
                elif 'tong xq' in hk:
                    xq2d_floor_idx = idx
            continue
        if k0 in LEGACY_LABELS['weeklyIncludedSites']:
            floor_anchor_phys = floor_anchor_phys or phys
            floor_sa += (finite_num(vals[sa_floor_idx]) or 0.0) if sa_floor_idx is not None and sa_floor_idx < len(vals) else 0.0
            floor_xq2d += (finite_num(vals[xq2d_floor_idx]) or 0.0) if xq2d_floor_idx is not None and xq2d_floor_idx < len(vals) else 0.0
            floor_xq3d += (finite_num(vals[xq3d_floor_idx]) or 0.0) if xq3d_floor_idx is not None and xq3d_floor_idx < len(vals) else 0.0
            continue
        if any(k0.startswith(prefix) for prefix in LEGACY_LABELS['weeklyExcludedPrefixes']):
            continue
        if k0.startswith('tong sa') or k0.startswith('tong xq'):
            mod = 'SA' if 'sa' in k0 else ('XQ3D' if '3d' in k0 else 'XQ2D')
            default_price = 355000 if mod == 'SA' else (850000 if mod == 'XQ2D' else 1500000)
            floor_fallback = floor_sa if mod == 'SA' else (floor_xq2d if mod == 'XQ2D' else floor_xq3d)
            offset = 2 if qty_idx >= 3 else 1
            q_cell = vals[offset] if offset < len(vals) else None
            p_cell = vals[offset + 1] if offset + 1 < len(vals) else None
            a_cell = vals[offset + 2] if offset + 2 < len(vals) else None
            q_sub, p_sub, a_sub = finite_num(q_cell), finite_num(p_cell), finite_num(a_cell)
            if q_sub is not None and q_sub >= 50000:
                a_sub = p_sub if (p_sub is not None and p_sub >= q_sub) else a_sub
                p_sub, q_sub, q_cell = q_sub, None, None
            if p_sub is None or p_sub < 50000:
                p_sub = float(default_price)
            if q_cell is not None and q_sub == 0:
                seen_ksktq_summary[mod] = True
                continue
            if (q_sub is None or q_sub <= 0) and a_sub is not None and a_sub > 0:
                q_sub = round(a_sub / p_sub)
            if (q_sub is None or q_sub <= 0) and q_cell is None and floor_fallback > 0:
                q_sub = floor_fallback
            seen_ksktq_summary[mod] = True
            if q_sub is not None and q_sub > 0:
                unit_p, gross_p = int(round(p_sub)), int(round(q_sub * int(round(p_sub))))
                s_code = 'KSKTQ-SA' if mod == 'SA' else ('KSKTQ-XQ2D' if mod == 'XQ2D' else 'KSKTQ-XQ3D')
                s_name = 'Siêu âm vú KSKTQ (Khu vực Một & Hai)' if mod == 'SA' else ('X-quang vú 2D KSKTQ (Khu vực Một & Hai)' if mod == 'XQ2D' else 'X-quang vú 3D KSKTQ (Khu vực Một & Hai)')
                ksktq_qty[mod] += q_sub
                sub_extracted.append(make_row(phys, s_code, s_name, q_sub, unit_p, gross_p, ord_dept='KSKTQ', perf_dept='CDHA', section_tag='KSKTQ'))

    for mod, fl_qty, def_p, s_code, s_name in (
        ('SA', floor_sa, 355000, 'KSKTQ-SA', 'Siêu âm vú KSKTQ (Khu vực Một & Hai)'),
        ('XQ2D', floor_xq2d, 850000, 'KSKTQ-XQ2D', 'X-quang vú 2D KSKTQ (Khu vực Một & Hai)'),
        ('XQ3D', floor_xq3d, 1500000, 'KSKTQ-XQ3D', 'X-quang vú 3D KSKTQ (Khu vực Một & Hai)'),
    ):
        if not seen_ksktq_summary[mod] and fl_qty > 0 and floor_anchor_phys is not None:
            ksktq_qty[mod] += fl_qty
            sub_extracted.append(make_row(floor_anchor_phys, s_code, s_name, fl_qty, def_p, int(round(fl_qty * def_p)), ord_dept='KSKTQ', perf_dept='CDHA', salt=mod, section_tag='KSKTQ'))

    inp_pid_idx, inp_tot_idx, inp_drug_idx, inp_vtth_idx = (2 if qty_idx >= 3 else 1), qty_idx, price_idx, amt_idx
    inp_net_idx = (amt_idx + 1) if amt_idx is not None else None
    for phys, vals in section_rows['INPATIENT']:
        row_hks = [header_key(v) for v in vals[:9]]
        if any('tong doanh thu' in hk or 'pid' in hk for hk in row_hks):
            for idx, hk in enumerate(row_hks):
                if 'pid' in hk:
                    inp_pid_idx = idx
                elif 'tong doanh thu' in hk:
                    inp_tot_idx = idx
                elif hk == 'duoc':
                    inp_drug_idx = idx
                elif hk == 'vtth':
                    inp_vtth_idx = idx
                elif hk == 'thanh tien':
                    inp_net_idx = idx
            continue
        if is_total_label(header_key(vals[0]) if vals else ''):
            continue
        pid_visit = str(vals[inp_pid_idx] or '').strip() if inp_pid_idx is not None and inp_pid_idx < len(vals) else ''
        tot_rev = finite_num(vals[inp_tot_idx]) if inp_tot_idx is not None and inp_tot_idx < len(vals) else None
        drug_cost = (finite_num(vals[inp_drug_idx]) if inp_drug_idx is not None and inp_drug_idx < len(vals) else None) or 0.0
        mat_cost = (finite_num(vals[inp_vtth_idx]) if inp_vtth_idx is not None and inp_vtth_idx < len(vals) else None) or 0.0
        net_col_val = finite_num(vals[inp_net_idx]) if inp_net_idx is not None and inp_net_idx < len(vals) else None
        net_rev = (int(round(tot_rev - drug_cost - mat_cost)) if int(round(tot_rev - drug_cost - mat_cost)) > 0 else int(round(tot_rev))) if (tot_rev is not None and tot_rev > 50000) else (int(round(net_col_val)) if (net_col_val is not None and net_col_val > 50000) else None)
        if net_rev is not None and 0 < net_rev <= 10_000_000_000:
            sub_extracted.append(make_row(phys, 'NOI-TRU-VU', 'Điều trị Nội trú Khoa Một', 1, net_rev, net_rev, ord_dept='VU', perf_dept='VU', salt=pid_visit or str(phys), section_tag='INPATIENT'))

    ck_qty_idx = 2 if qty_idx >= 3 else 1
    ck_price_idx, ck_amt_idx = ck_qty_idx + 1, ck_qty_idx + 2
    for phys, vals in section_rows['OTHER_DEPT']:
        row_hks = [header_key(v) for v in vals[:7]]
        if any(hk in {'so luong', 'gia tien'} for hk in row_hks):
            for idx, hk in enumerate(row_hks):
                if hk in {'so luong', 'sl'}:
                    ck_qty_idx = idx
                elif hk in {'gia tien', 'don gia'}:
                    ck_price_idx = idx
                elif hk in {'thanh tien', 'doanh thu'}:
                    ck_amt_idx = idx
            continue
        if is_total_label(header_key(vals[0]) if vals else ''):
            continue
        lbl = next((str(v).strip() for v in vals[:ck_qty_idx] if v is not None and str(v).strip()), '')
        q_cell = vals[ck_qty_idx] if ck_qty_idx < len(vals) else None
        p_cell = vals[ck_price_idx] if ck_price_idx < len(vals) else None
        a_cell = vals[ck_amt_idx] if ck_amt_idx < len(vals) else None
        q_sub, p_sub, a_sub = finite_num(q_cell), finite_num(p_cell), finite_num(a_cell)
        if q_cell is not None and q_sub == 0:
            continue
        fixed_ck = lookup_fixed_service(lbl, lbl, 'OTHER_DEPT', dyn_lookup) if lbl else None
        if (p_sub is None or p_sub <= 0) and fixed_ck and fixed_ck.get('price', 0) > 0:
            p_sub = float(fixed_ck['price'])
        if (q_sub is None or q_sub <= 0) and a_sub is not None and a_sub > 0 and p_sub is not None and p_sub > 0:
            q_sub = round(a_sub / p_sub)
        elif (q_sub is None or q_sub <= 0) and a_sub is not None and a_sub > 0 and (p_sub is None or p_sub <= 0):
            q_sub, p_sub = 1.0, a_sub
        if q_sub is None or q_sub <= 0 or p_sub is None or p_sub <= 0:
            continue
        unit_p, gross_p = int(round(p_sub)), int(round(q_sub * int(round(p_sub))))
        if unit_p > 10_000_000_000 or gross_p > 9_000_000_000_000_000:
            continue
        lbl_k = header_key(lbl)
        if 'sieu am' in lbl_k:
            ck_khac_qty['SA'] += q_sub
        elif '3d' in lbl_k:
            ck_khac_qty['XQ3D'] += q_sub
        elif 'xquang' in lbl_k or 'xq' in lbl_k:
            ck_khac_qty['XQ2D'] += q_sub
        elif lbl_k == 'mri':
            ck_khac_qty['MRI'] += q_sub
        if fixed_ck:
            ck_khac_qty['BY_CODE'][fixed_ck['code']] = ck_khac_qty['BY_CODE'].get(fixed_ck['code'], 0.0) + q_sub
        sub_extracted.append(make_row(phys, f'CK-KHAC-{unit_p}', f'Chuyên khoa khác · {lbl or "Cận lâm sàng"} ({unit_p:,} đ)', q_sub, unit_p, gross_p, ord_dept='VU', perf_dept='CDHA', section_tag='OTHER_DEPT'))

    return sub_extracted, upsale_qty_by_code, ck_khac_qty, ksktq_qty
