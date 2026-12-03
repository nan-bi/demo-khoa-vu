"""Current-period view for Part 2, preserving the distinction between totals and services."""
from datetime import date, timedelta
from data_rules import aggregate, business_date, validate

SOURCES = [('dtNgoaiTru', 'Ngoại trú'), ('dtSktq', 'Khám SKTQ'),
           ('dtNoiTru', 'Nội trú'), ('dtCkKhac', 'Chuyên khoa khác'), ('dtUpsale', 'Upsale')]


def current_overview(payload):
    start, end = payload['dateRange']
    end_exclusive = (date.fromisoformat(end) + timedelta(days=1)).isoformat()
    rows = payload.get('rows') or []
    catalog = payload.get('catalog') or []
    records = [record for record in payload.get('records') or []
               if record['from'] <= end and record['to'] >= start]
    details = [row for row in rows if not str(row.get('service_code') or '').startswith('DK-')]
    checked = validate(details, catalog, suspected_duplicates=True)
    summary = aggregate(checked['valid'], catalog, start, end_exclusive)
    completed = summary['completed']
    source_count = sum(start <= (business_date(row.get('completed_at')) or '') < end_exclusive for row in rows)
    table = []
    drilldown = {}
    if completed:
        for item in summary['table']:
            if not item['qty'] and not item['gross']:
                continue
            has_net = any(row.get('service_code') == item['code'] and row.get('completed_net_vnd') is not None for row in completed)
            table.append({'key': item['code'], 'name': item['name'], 'qty': item['qty'], 'gross': item['gross'], 'net': item['net'] if has_net else None})
            drilldown[item['code']] = [
                {'period': business_date(row.get('completed_at')), 'name': row.get('service_name') or item['name'],
                 'qty': row.get('completed_qty'), 'gross': row.get('completed_gross_vnd'),
                 'net': row.get('completed_net_vnd'), 'source': row.get('source_file'), 'sheet': row.get('source_sheet'),
                 'calculationRow': {key: row.get(key) for key in ['status', 'in_snapshot', 'service_code', 'service_name',
                                      'completed_qty', 'unit_price_vnd', 'completed_gross_vnd', 'completed_net_vnd',
                                      'discount_known', 'discount_vnd', 'price_mode', 'package_allocation_vnd',
                                      'source_file', 'source_sheet', 'source_row']}}
                for row in completed if row.get('service_code') == item['code']]
    elif records:
        for key, name in SOURCES:
            gross = sum(record.get(key) or 0 for record in records)
            table.append({'key': key, 'name': name, 'qty': None, 'gross': gross, 'net': None})
            drilldown[key] = [{'period': record['periodLabel'], 'name': name, 'qty': None,
                              'gross': record.get(key) or 0, 'net': None, 'source': record.get('sourceFile'),
                              'calculationRow': {'status': 'HOANTHANH', 'in_snapshot': 1, 'source_is_aggregate': True,
                                                 'service_code': key, 'service_name': name, 'source_file': record.get('sourceFile'),
                                                 'source_sheet': record['periodLabel'], 'completed_gross_vnd': record.get(key) or 0}}
                             for record in records]
    known_net = [row for row in completed if row.get('completed_net_vnd') is not None]
    total = sum(record['totalRevenue'] for record in records) if records else (summary['gross'] if completed else None)
    return {'totalRevenue': total, 'completedQty': summary['qty'] if completed else None,
            'netRevenue': summary['net'] if known_net else None, 'missingNet': summary['missing'],
            'completedRecords': len(completed) if completed else None, 'sourceRecords': source_count,
            'periodCount': len(records), 'hasServiceDetails': bool(completed), 'table': table,
            'chart': [item for item in table if item['key'] != 'NOI-TRU-VU'], 'details': drilldown,
            'issueCount': len(checked['issues'])}
