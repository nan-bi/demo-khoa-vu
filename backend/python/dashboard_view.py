"""UI-ready aggregated views computed in Python from canonical business rules."""
from copy import deepcopy
from datetime import datetime, timezone
from uuid import uuid4

from classification import (BILLING_NAMES, ROUTE_NAMES, breast_aggregate,
                            finance_routes, normalize_dept, resolve_dept,
                            revenue_scope, revenue_snapshot, selected_rows,
                            service_calculation, validate_config)
from data_rules import (aggregate, business_date, edited_row, number,
                        sum_money, sum_quantity, validate)
from department_revenue import NAMES as DEPT_NAMES, department_revenue
from patient_identity import identity_review
from price_memory import build_known_service_memory
from briefing_inputs import resolve_briefing_inputs
from revenue_engine import billing_type, calculate


def dept_key(value):
    return resolve_dept(value) or normalize_dept(value)


def summarize_performing_group(rows):
    completed = [r for r in rows if r.get('status') == 'HOANTHANH' and number(r.get('in_snapshot')) == 1]
    by_service = {}
    by_dept = {}
    total_qty = 0
    total_gross = 0
    total_net = 0
    for r in completed:
        qty = float(number(r.get('completed_qty')) or 0)
        gross = int(number(r.get('completed_gross_vnd')) or 0)
        net = int(number(r.get('completed_net_vnd')) or 0) if r.get('completed_net_vnd') is not None else 0
        total_qty += qty
        total_gross += gross
        total_net += net
        s_key = r.get('service_code') or r.get('service_name') or 'DV'
        dk = dept_key(r.get('performing_dept'))
        d_label = DEPT_NAMES.get(dk) or r.get('performing_dept') or ''
        item = by_service.setdefault(s_key, {
            'code': r.get('service_code'),
            'name': r.get('service_name') or r.get('service_code'),
            'group': r.get('group') or '',
            'dept': d_label,
            'qty': 0,
            'gross': 0,
            'net': 0,
        })
        item['qty'] += qty
        item['gross'] += gross
        item['net'] += net

        d_name = d_label or 'Khoa khác'
        d_item = by_dept.setdefault(d_name, {'name': d_name, 'qty': 0, 'gross': 0, 'net': 0})
        d_item['qty'] += qty
        d_item['gross'] += gross
        d_item['net'] += net

    services = sorted(by_service.values(), key=lambda x: (-x['gross'], -x['qty']))
    departments = sorted(by_dept.values(), key=lambda x: (-x['gross'], -x['qty']))
    return {
        'qty': round(total_qty, 6) if total_qty % 1 else int(total_qty),
        'gross': total_gross,
        'net': total_net,
        'records': len(completed),
        'services': services,
        'departments': departments,
    }


def build_perf_summaries(rows, all_value='ALL'):
    completed = [r for r in rows if r.get('status') == 'HOANTHANH' and number(r.get('in_snapshot')) == 1]
    vu_rows = [r for r in completed if resolve_dept(r.get('performing_dept')) == 'VU']
    other_rows = [r for r in completed if resolve_dept(r.get('performing_dept')) != 'VU']
    all_entry = {'title': 'Tất cả dịch vụ đã thực hiện (Khoa Một & Khoa khác)', 'summary': summarize_performing_group(completed), 'showDepts': True}
    out = {
        'ALL': all_entry,
        'PERFORMING_VU': {'title': 'Các dịch vụ Khoa Một thực hiện', 'summary': summarize_performing_group(vu_rows), 'showDepts': False},
        'PERFORMING_OTHER': {'title': 'Các dịch vụ Khoa khác thực hiện', 'summary': summarize_performing_group(other_rows), 'showDepts': True},
    }
    if all_value != 'ALL':
        out[all_value] = all_entry
    return out


def calculation_status(state, checked, stats, config=None, scope=None):
    sc_cfg = config if config is not None else (state or {}).get('serviceCalculation')
    if scope is None:
        scope = revenue_scope(checked['valid'], sc_cfg or {})
    dates = sorted(filter(None, (
        business_date(r.get('completed_at'))
        for r in scope['included']
        if r.get('status') == 'HOANTHANH' and number(r.get('in_snapshot')) == 1
    )))
    reasons = {}
    for issue in checked.get('issues') or []:
        for reason in issue.get('reasons') or []:
            reasons[reason] = reasons.get(reason, 0) + 1
    imports = (state or {}).get('imports') or []
    ref_rows = sum(len(t.get('rows') or []) for f in imports for t in (f.get('referenceTables') or []))
    return {
        'source': len((state or {}).get('rows') or []),
        'valid': len(checked.get('valid') or []),
        'blocked': len(checked.get('issues') or []),
        'excluded': len((state or {}).get('excluded') or []),
        'included': len(scope['included']),
        'outside': len(scope['excluded']),
        'pending': len(scope['pending']),
        'inPeriod': len(stats.get('completed') or []),
        'referenceRows': ref_rows,
        'availableRange': [dates[0], dates[-1]] if dates else None,
        'reasons': sorted(([k, v] for k, v in reasons.items()), key=lambda item: -item[1]),
    }


def filter_rows_by_perf(rows, perf_filter):
    if not perf_filter or perf_filter == 'ALL':
        return rows
    if perf_filter == 'PERFORMING_VU':
        return [r for r in rows if resolve_dept(r.get('performing_dept')) == 'VU']
    if perf_filter == 'PERFORMING_OTHER':
        return [r for r in rows if resolve_dept(r.get('performing_dept')) != 'VU']
    if perf_filter == 'VU_INTERNAL':
        return [r for r in rows if resolve_dept(r.get('ordering_dept')) == 'VU' and resolve_dept(r.get('performing_dept')) == 'VU']
    if perf_filter == 'VU_OUTBOUND':
        return [r for r in rows if resolve_dept(r.get('ordering_dept')) == 'VU' and resolve_dept(r.get('performing_dept')) != 'VU']
    if perf_filter == 'VU_INBOUND':
        return [r for r in rows if resolve_dept(r.get('ordering_dept')) != 'VU' and resolve_dept(r.get('performing_dept')) == 'VU']
    if perf_filter == 'EXTERNAL_UNRELATED':
        return [r for r in rows if resolve_dept(r.get('ordering_dept')) != 'VU' and resolve_dept(r.get('performing_dept')) != 'VU']
    return [r for r in rows if (resolve_dept(r.get('performing_dept')) or r.get('performing_dept')) == perf_filter]


def overview_bundle(payload):
    rows = payload.get('rows') or []
    catalog = payload.get('catalog') or []
    config = payload.get('config') or {}
    start = payload['from']
    end = payload['toExclusive']
    perf_filter = payload.get('perfFilter') or 'ALL'
    state_summary = payload.get('stateSummary') or {'rows': rows, 'excluded': [], 'imports': [], 'serviceCalculation': config}

    checked = validate(rows, catalog, suspected_duplicates=True)
    identity_notes = identity_review(rows)
    valid = checked['valid']
    scope_obj = revenue_scope(valid, config)

    full_period_agg = aggregate(valid, catalog, start, end)
    stats_raw = aggregate(scope_obj['included'], catalog, start, end)
    stats = {
        k: v for k, v in stats_raw.items() if k != 'ordered'
    }
    stats.update({
        'revenueScope': 'ORDERING_VU',
        'scopeLabel': 'Khoa Một chỉ định · bao gồm khoa khác thực hiện',
        'classification': {
            'version': 'VU-REVENUE-NB-1',
            'included': len(scope_obj['included']),
            'excluded': len(scope_obj['excluded']),
            'pending': len(scope_obj['pending']),
            'reviewedPairs': len((config or {}).get('departmentPairs') or {}),
        },
    })

    comp = full_period_agg['completed']
    try:
        dept_overview = department_revenue(comp, config, _scope=scope_obj)
    except ValueError as err:
        dept_overview = {'error': str(err)}

    try:
        validate_config(config)
        live_revenue = dict(department='ORDERING_VU', configuration=deepcopy(config), **calculate(stats['completed'], config))
    except ValueError as err:
        live_revenue = {'error': str(err)}

    if perf_filter == 'ALL':
        raw_overview_agg = full_period_agg
    else:
        raw_overview_agg = aggregate(filter_rows_by_perf(valid, perf_filter), catalog, start, end)

    try:
        validate_config(config)
        all_live_revenue = dict(department='ALL', configuration=deepcopy(config), **calculate(raw_overview_agg['completed'], config))
    except ValueError as err:
        all_live_revenue = {'error': str(err)}

    vu_comp = [r for r in comp if resolve_dept(r.get('performing_dept')) == 'VU']
    other_comp = [r for r in comp if resolve_dept(r.get('performing_dept')) != 'VU']

    def quick_sum(rs):
        return {
            'qty': sum_quantity(r.get('completed_qty') for r in rs),
            'gross': sum_money(r.get('completed_gross_vnd') for r in rs),
            'net': sum_money(r['completed_net_vnd'] for r in rs if r.get('completed_net_vnd') is not None),
            'records': len(rs),
        }

    valid_scoped_order_ids = [r.get('order_id') for r in scope_obj['included'] if r.get('order_id')]
    stats_comp_ids = {id(r) for r in stats['completed']}
    route_buckets = {key: [] for key in ROUTE_NAMES}
    route_map = {'VU_INTERNAL': 'INTERNAL', 'VU_OUTBOUND': 'OUTBOUND', 'VU_INBOUND': 'INBOUND', 'EXTERNAL_UNRELATED': 'EXTERNAL'}
    for record in scope_obj['records']:
        row = record['row']
        if id(row) in stats_comp_ids and row.get('status') == 'HOANTHANH' and number(row.get('in_snapshot')) == 1:
            route_buckets[route_map.get(record['label'], 'UNKNOWN')].append(row)
    routes = [
        {'key': key, 'label': ROUTE_NAMES[key], 'rows': own, 'qty': sum_quantity(r['completed_qty'] for r in own), 'gross': sum_money(r['completed_gross_vnd'] for r in own)}
        for key, own in route_buckets.items()
    ]
    calc_status = calculation_status(state_summary, checked, stats, config, scope=scope_obj)

    period_agg = {k: v for k, v in full_period_agg.items() if k not in ('ordered', 'table')}
    overview_agg = {k: v for k, v in raw_overview_agg.items() if k not in ('ordered', 'completed')}

    out = {
        'result': checked,
        'briefingInputs': resolve_briefing_inputs(state_summary.get('imports') or [], payload.get('briefingScope') or {}, start, end, comp),
        'identityWarnings': identity_notes,
        'periodAgg': period_agg,
        'stats': stats,
        'deptOverview': dept_overview,
        'liveRevenue': live_revenue,
        'overviewAgg': overview_agg,
        'allLiveRevenue': all_live_revenue,
        'overviewPerfSummary': {'all': quick_sum(comp), 'vu': quick_sum(vu_comp), 'other': quick_sum(other_comp)},
        'perfSummaries': build_perf_summaries(comp, 'ALL'),
        'financeRoutes': routes,
        'calculationStatus': calc_status,
        'scopedValidOrderIds': valid_scoped_order_ids,
    }
    if payload.get('includePriceMemory'):
        pm_state = payload.get('priceMemoryState') or state_summary
        out['memorizedServices'] = build_known_service_memory(pm_state, catalog)
    return out


def calculation_view(payload):
    completed = payload.get('rows') or []
    config = payload.get('config') or {}
    department_id = payload.get('department') or 'ORDERING_ALL'
    catalog = payload.get('catalog') or []

    calc = service_calculation(completed, config, department_id)
    pending = len(revenue_scope(completed, config)['pending'])

    seen_depts = {}
    for r in completed:
        if r.get('status') != 'HOANTHANH' or number(r.get('in_snapshot')) != 1:
            continue
        code = resolve_dept(r.get('performing_dept')) or r.get('performing_dept')
        if code and code not in seen_depts:
            label = DEPT_NAMES.get(dept_key(code)) or code
            seen_depts[code] = {'value': code, 'label': f'Khoa thực hiện: {label}'}

    order_all_rows = selected_rows(completed, config, 'ORDERING_ALL')
    vu_rows = [r for r in order_all_rows if resolve_dept(r.get('performing_dept')) == 'VU']
    other_rows = [r for r in order_all_rows if resolve_dept(r.get('performing_dept')) != 'VU']
    other_by_dept = {}
    for r in other_rows:
        code = resolve_dept(r.get('performing_dept')) or r.get('performing_dept') or 'OTHER'
        label = DEPT_NAMES.get(dept_key(r.get('performing_dept'))) or r.get('performing_dept') or 'Khoa khác'
        entry = other_by_dept.setdefault(label, {'dept': label, 'code': code, 'qty': 0, 'gross': 0, 'net': 0, 'services': set(), 'rows': []})
        entry['qty'] += float(number(r.get('completed_qty')) or 0)
        entry['gross'] += int(number(r.get('completed_gross_vnd')) or 0)
        if r.get('completed_net_vnd') is not None:
            entry['net'] += int(number(r.get('completed_net_vnd')) or 0)
        entry['services'].add(r.get('service_name') or r.get('service_code'))
        entry['rows'].append(r)

    other_depts = sorted(
        ({**v, 'qty': round(v['qty'], 6) if v['qty'] % 1 else int(v['qty']), 'services': sorted(v['services'])} for v in other_by_dept.values()),
        key=lambda x: -x['gross'],
    )
    performing_comparison = {
        'all': summarize_performing_group(order_all_rows),
        'vu': summarize_performing_group(vu_rows),
        'other': summarize_performing_group(other_rows),
        'otherDepts': other_depts,
    }

    group_by_code = {c.get('code'): c.get('group') for c in catalog if isinstance(c, dict) and c.get('code')}
    dept_rows = selected_rows(completed, config, department_id)
    groups_map = {}
    for r in dept_rows:
        g = group_by_code.get(r.get('service_code')) or r.get('group') or 'Chỉ định khác'
        groups_map.setdefault(g, []).append(r)

    def sum_bucket(rs):
        q = sum(float(number(x.get('completed_qty')) or 0) for x in rs)
        return {
            'rows': rs,
            'qty': round(q, 6) if q % 1 else int(q),
            'gross': sum(int(number(x.get('completed_gross_vnd')) or 0) for x in rs),
            'net': sum(int(number(x.get('completed_net_vnd')) or 0) for x in rs if x.get('completed_net_vnd') is not None),
        }

    clinical_groups = []
    for g, rs in groups_map.items():
        buckets = {btype: sum_bucket([x for x in rs if billing_type(x, config) == btype]) for btype in BILLING_NAMES}
        g_vu = [x for x in rs if resolve_dept(x.get('performing_dept')) == 'VU']
        g_other = [x for x in rs if resolve_dept(x.get('performing_dept')) != 'VU']
        vu_q = sum(float(number(x.get('completed_qty')) or 0) for x in g_vu)
        other_q = sum(float(number(x.get('completed_qty')) or 0) for x in g_other)
        perf_depts = ', '.join(dict.fromkeys(DEPT_NAMES.get(dept_key(x.get('performing_dept'))) or x.get('performing_dept') or '' for x in rs if x.get('performing_dept')))
        clinical_groups.append({
            'kind': g,
            'label': g,
            **sum_bucket(rs),
            'hoverSummary': summarize_performing_group(rs),
            'vuQty': round(vu_q, 6) if vu_q % 1 else int(vu_q),
            'vuRows': g_vu,
            'otherQty': round(other_q, 6) if other_q % 1 else int(other_q),
            'otherRows': g_other,
            'perfDepts': perf_depts,
            'serviceCount': len({x.get('service_code') for x in rs}),
            'buckets': buckets,
        })
    clinical_groups.sort(key=lambda x: (-x['gross'], -x['qty']))

    return {
        'result': calc,
        'pending': pending,
        'performingDepts': list(seen_depts.values()),
        'performingComparison': performing_comparison,
        'allClinicalGroups': clinical_groups,
        'perfSummaries': build_perf_summaries(order_all_rows, 'ORDERING_ALL'),
    }


def apply_data_edit(payload):
    state = payload['state']
    index = payload['index']
    patch = payload['patch']
    reason = payload.get('reason')
    expected_revision = payload['expectedRevision']
    actor = payload.get('actor') or 'Nhập / đối soát'
    catalog = payload.get('catalog') or []

    if state.get('revision') != expected_revision:
        raise ValueError('Nguồn đã đổi ở phiên khác. Mở lại dòng trước khi sửa.')
    if actor != 'Nhập / đối soát':
        raise ValueError('Tài khoản này chỉ được xem dữ liệu.')
    if state.get('report'):
        raise ValueError('Nguồn đã chốt báo cáo. Mở kỳ làm việc mới trước khi sửa.')
    rows = state.get('rows') or []
    excluded = set(state.get('excluded') or [])
    if not isinstance(index, int) or isinstance(index, bool) or index < 0 or index >= len(rows) or index in excluded:
        raise ValueError('Dòng không còn được phép chỉnh sửa.')
    if not isinstance(reason, str) or len(reason.strip()) < 8:
        raise ValueError('Ghi lý do chỉnh sửa tối thiểu 8 ký tự.')

    before = rows[index]
    after = edited_row(before, patch, catalog)
    next_rows = [after if i == index else r for i, r in enumerate(rows)]
    active = [(r, i) for i, r in enumerate(next_rows) if i not in excluded]
    old_check = validate([rows[i] for _, i in active], catalog)
    new_check = validate([r for r, _ in active], catalog)
    local_pos = next(pos for pos, (_, orig_i) in enumerate(active) if orig_i == index)
    old_issue_keys = {f"{e['index']}:{rs}" for e in old_check['issues'] for rs in e['reasons']}
    new_issues = [e for e in new_check['issues'] if e['index'] == local_pos or any(f"{e['index']}:{rs}" not in old_issue_keys for rs in e['reasons'])]
    if new_issues:
        msgs = list(dict.fromkeys(rs for e in new_issues for rs in e['reasons']))
        raise ValueError('; '.join(msgs))
    if any(d['index'] == local_pos for d in new_check['duplicates']):
        raise ValueError('Chỉnh sửa tạo dòng trùng với một chỉ định đã có.')

    changes = [
        {'field': k, 'before': before.get(k), 'after': after.get(k)}
        for k in after
        if not (before.get(k) == after.get(k) or (before.get(k) is None and after.get(k) is None))
    ]
    if not changes:
        raise ValueError('Chưa có nội dung thay đổi.')

    next_state = deepcopy(state)
    next_state['rows'] = next_rows
    edits = next_state.setdefault('dataEdits', [])
    edits.insert(0, {
        'id': str(uuid4()),
        'index': index,
        'order_id': before.get('order_id'),
        'source_file': before.get('source_file'),
        'source_sheet': before.get('source_sheet') or 'CANONICAL',
        'source_row': before.get('source_row'),
        'time': datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z'),
        'actor': actor,
        'reason': reason.strip(),
        'changes': changes,
    })
    return next_state
