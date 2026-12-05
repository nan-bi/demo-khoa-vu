import math
import re
import unicodedata
from datetime import date

from price_memory import header_key
from weekly_sections import parse_sheet_week_range
from data_rules import business_date


LABELS = {
    'benignCount': {'benh ly sieu am', 'so ca benh ly sieu am', 'benh ly sa'},
    'br4Count': {'bi rads 4', 'birads 4', 'br 4'},
    'br5Count': {'bi rads 5', 'birads 5', 'br 5'},
    'over40Count': {'khach x quang tren 40 tuoi', 'khach xquang tren 40 tuoi', 'so khach x quang tren 40 tuoi'},
    'comparisonTarget': {'chi tieu ap dung cho ky', 'chi tieu doanh thu', 'chi tieu'},
    'comparisonBaseline': {'doanh thu tham chieu', 'doanh thu trung binh tuan 6 thang dau nam', 'doanh thu tb tuan 6 thang dau nam'},
    'workDays': {'ngay lam viec', 'so ngay lam viec'},
    'visits': {'luot kham', 'so luot kham', 'tong luot kham', 'tong so luot kham'},
    'revisits': {'tai kham', 'luot tai kham', 'so luot tai kham'},
}


def normalized(value):
    return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]', ' ', header_key(value))).strip()


def metric_key(label):
    raw = ''.join(c for c in unicodedata.normalize('NFD', str(label or '').lower()) if not unicodedata.combining(c)).replace('\u200b', '')
    if re.search(r'br\s*≥\s*5|bi.?rads\s*≥\s*5', raw):
        return 'br5PlusCount'
    if re.search(r'xq\s*≥\s*40|x.?quang\s*≥\s*40', raw):
        return 'atLeast40Count'
    name = normalized(re.sub(r'\s*\((VND|đ|lượt|ca|người)\)\s*$', '', str(label), flags=re.I))
    if name == 'br4':
        return 'br4Count'
    return next((key for key, labels in LABELS.items() if name in labels or name == normalized(key)), None)


def numeric(value, key):
    if value is None or isinstance(value, bool) or str(value).strip() == '':
        return None
    text = str(value).strip()
    if re.fullmatch(r'\d{1,3}(\.\d{3})+', text):
        text = text.replace('.', '')
    elif re.fullmatch(r'\d{1,3}(,\d{3})+', text):
        text = text.replace(',', '')
    else:
        text = text.replace(',', '.')
    try:
        value = float(text)
    except (ValueError, TypeError):
        return None
    if not math.isfinite(value) or value < 0 or value > 9007199254740991:
        return None
    if key != 'workDays' and not value.is_integer():
        return None
    return int(value) if value.is_integer() else value


def iso_date(value):
    text = str(value or '').strip()
    for pattern in [r'^(\d{4})-(\d{2})-(\d{2})$', r'^(\d{2})/(\d{2})/(\d{4})$']:
        match = re.fullmatch(pattern, text)
        if match:
            parts = [int(x) for x in match.groups()]
            try:
                return date(*(parts if pattern.startswith('^(\\d{4}') else parts[::-1])).isoformat()
            except ValueError:
                return None
    return None


def extract_briefing_inputs(table):
    columns = table.get('columns') or []
    keys = {col: normalized(col) for col in columns}
    value_cols = [col for col in columns if keys[col] in {'so luong', 'sl', 'gia tri', 'value', 'quantity'}]
    doctor_col = next((col for col in columns if keys[col] in {'bac si', 'doctor', 'bac si lam sang'}), None)
    start_col = next((col for col in columns if keys[col] in {'tu ngay', 'from'}), None)
    end_col = next((col for col in columns if keys[col] in {'den ngay', 'to'}), None)
    span = parse_sheet_week_range(table.get('sheet') or '', table.get('file') or '')
    entries = []
    grid = [[row.get(column) for column in columns] for row in table.get('rows') or []]
    grid.insert(0, columns)
    for index, cells in enumerate(grid[:-1]):
        metrics = [(position, metric_key(cell)) for position, cell in enumerate(cells) if metric_key(cell) in {'benignCount', 'br4Count', 'br5Count', 'br5PlusCount', 'over40Count', 'atLeast40Count'}]
        if len(metrics) < 2:
            continue
        metrics += [(position, 'benignCount') for position, cell in enumerate(cells) if normalized(cell) == 'benh ly']
        for position, key in metrics:
            value = numeric(grid[index + 1][position], key)
            if value is not None:
                physical = (table.get('sourceRows') or [])[index] if index < len(table.get('sourceRows') or []) else index + table.get('headerRow', 1) + 1
                entries.append(dict(key=key, value=value, doctor='', file=table.get('file'), sheet=table.get('sheet'), row=physical, start=span[0] if span else None, end=span[1] if span else None))
    for index, row in enumerate(table.get('rows') or []):
        if not isinstance(row, dict):
            continue
        start = iso_date(row.get(start_col)) if start_col else span[0] if span else None
        end = iso_date(row.get(end_col)) if end_col else span[1] if span else None
        physical = (table.get('sourceRows') or [])[index] if index < len(table.get('sourceRows') or []) else index + table.get('headerRow', 1) + 1
        candidates = []
        for column in columns:
            key = metric_key(column)
            if key:
                candidates.append((key, row.get(column)))
        for column in columns:
            key = metric_key(row.get(column))
            if key:
                if sum(metric_key(row.get(col)) in {'benignCount', 'br4Count', 'br5Count', 'br5PlusCount', 'over40Count', 'atLeast40Count'} for col in columns) >= 2:
                    continue
                position = columns.index(column)
                adjacent = row.get(columns[position + 1]) if position + 1 < len(columns) else None
                values = [adjacent] if numeric(adjacent, key) is not None else [row.get(col) for col in value_cols if col != column]
                if len(values) == 1:
                    candidates.append((key, values[0]))
        for key, value in candidates:
            parsed = numeric(value, key)
            doctor = str(row.get(doctor_col) or '').strip() if doctor_col else ''
            if parsed is not None and (key not in {'workDays', 'visits', 'revisits'} or doctor):
                entries.append(dict(key=key, value=parsed, doctor=doctor if key in {'workDays', 'visits', 'revisits'} else '',
                                    file=table.get('file'), sheet=table.get('sheet'), row=physical,
                                    start=start, end=end))
    section_headers = None
    for index, row in enumerate(table.get('rows') or []):
        cells = [row.get(column) for column in columns]
        names = [normalized(cell) for cell in cells]
        if any(name in {'so luot kham bs ls', 'so luot kham bac si lam sang'} for name in names):
            visit_position = next(i for i, name in enumerate(names) if name in {'so luot kham bs ls', 'so luot kham bac si lam sang'})
            section_headers = [''] * len(cells)
            section_headers[0] = 'Bác sĩ'
            section_headers[visit_position if visit_position else 2] = 'Lượt khám'
            for position, name in enumerate(names):
                if name == 'so ngay':
                    section_headers[position] = 'Ngày làm việc'
                elif metric_key(cells[position]) == 'revisits':
                    section_headers[position] = 'Tái khám'
            continue
        if any(name in {'bac si', 'ten bac si', 'doctor'} for name in names) and any(metric_key(cell) in {'visits', 'revisits', 'workDays'} for cell in cells):
            section_headers = cells
            continue
        if not section_headers:
            continue
        doc_index = next(i for i, cell in enumerate(section_headers) if normalized(cell) in {'bac si', 'ten bac si', 'doctor'})
        doctor = str(cells[doc_index] or '').strip()
        if not doctor or normalized(doctor) in {'tong', 'tong cong'}:
            section_headers = None
            continue
        if not any(numeric(cells[position], metric_key(label)) is not None for position, label in enumerate(section_headers) if metric_key(label) in {'visits', 'revisits', 'workDays'}):
            section_headers = None
            continue
        for position, label in enumerate(section_headers):
            key = metric_key(label)
            if key not in {'visits', 'revisits', 'workDays'}:
                continue
            value = numeric(cells[position], key)
            if value is not None:
                entries.append(dict(key=key, value=value, doctor=doctor, file=table.get('file'), sheet=table.get('sheet'),
                                    row=(table.get('sourceRows') or [])[index] if index < len(table.get('sourceRows') or []) else index + table.get('headerRow', 1) + 1,
                                    start=span[0] if span else None, end=span[1] if span else None))
    return entries


def supplemental_table(table):
    entries = extract_briefing_inputs(table)
    if not entries:
        return None
    return dict(file=table.get('file'), sheet=table.get('sheet'), hash=table.get('hash'),
                category='BRIEFING_SUPPLEMENTAL', label='Chỉ số bổ sung giao ban',
                headerRow=table.get('headerRow', 1), columns=list(entries[0]), rows=entries)


def resolve_briefing_inputs(imports, scope, start, end, rows=None):
    candidates = {}
    for imported in imports:
        if not scope.get('fileKey') or (imported.get('hash') or imported.get('file') or imported.get('name')) != scope['fileKey']:
            continue
        for table in imported.get('referenceTables') or []:
            entries = table.get('rows') or [] if table.get('category') == 'BRIEFING_SUPPLEMENTAL' else extract_briefing_inputs(table)
            for entry in entries:
                if not entry.get('start') or not entry.get('end') or not (start <= entry['start'] <= entry['end'] < end):
                    continue
                if scope.get('sheets') and entry.get('sheet') not in scope['sheets']:
                    continue
                identity = (entry['key'], entry.get('doctor') or '')
                candidates.setdefault(identity, []).append(entry)
    values, conflicts = {}, []
    for (key, doctor), entries in candidates.items():
        unique = {(item['value'], item['start'], item['end']) for item in entries}
        if len(unique) != 1:
            conflicts.append(dict(key=key, doctor=doctor))
            continue
        item = entries[0]
        evidence = dict(value=item['value'], file=item.get('file'), sheet=item.get('sheet'), row=item.get('row'))
        if key in {'workDays', 'visits', 'revisits'}:
            values.setdefault(key, {})[doctor] = evidence
        else:
            values[key] = evidence
    for key, evidence in derived_inputs(rows or [], start, end).items():
        if key not in values and not any(item['key'] == key for item in conflicts):
            values[key] = evidence
    return dict(values=values, conflicts=conflicts)


def derived_inputs(rows, start, end):
    groups = {'us': [], 'xq': []}
    for row in rows:
        day = business_date(row.get('completed_at'))
        if row.get('status') != 'HOANTHANH' or row.get('in_snapshot') != 1 or not day or not start <= day < end:
            continue
        name = normalized(row.get('service_name'))
        code = str(row.get('service_code') or '')
        if code.startswith('FA.04.') or 'sieu am' in name:
            groups['us'].append(row)
        elif code.startswith('FA.05.') or 'x quang' in name or 'xquang' in name or 'nhu anh' in name:
            groups['xq'].append(row)
    result = {}
    for key, kind, predicate, field in [('br4Count', 'us', lambda v: v == 4, 'birads'), ('br5Count', 'us', lambda v: v == 5, 'birads'), ('over40Count', 'xq', lambda v: v > 40, 'patient_age')]:
        cases = {}
        complete = bool(groups[kind])
        for row in groups[kind]:
            patient = row.get('patient_id')
            value = numeric(row.get(field), key)
            if field == 'patient_age' and value is None:
                born = iso_date(row.get('patient_dob'))
                if born:
                    born_date, completed_date = date.fromisoformat(born), date.fromisoformat(business_date(row['completed_at']))
                    value = completed_date.year - born_date.year - ((completed_date.month, completed_date.day) < (born_date.month, born_date.day))
                    if value < 0:
                        value = None
            if not patient or str(patient).startswith('SUMMARY-') or value is None or (field == 'birads' and value > 6):
                complete = False
                break
            identity = (patient, row.get('visit_id') or business_date(row.get('completed_at'))) if field == 'birads' else patient
            cases.setdefault(identity, set()).add(value)
        if complete and all(len(items) == 1 for items in cases.values()):
            first = groups[kind][0]
            result[key] = dict(value=sum(predicate(next(iter(items))) for items in cases.values()), file=first.get('source_file'), sheet=first.get('source_sheet'), row=None)
    return result
