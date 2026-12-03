"""Attribute chart totals only to doctors and counts explicitly recorded in a row."""
import json
import re
import unicodedata
from decimal import Decimal


def doctor_counts(value, quantity):
    counts = {}
    labels = {}
    for token in re.split(r'[;,\n]+', str(value or '')):
        token = token.strip()
        if not token:
            continue
        match = re.fullmatch(r'(.+?):\s*(\d+(?:\.\d+)?)', token)
        name = match.group(1) if match else token
        name = re.sub(r'^(?:bác\s*sĩ|bs)\.?\s*', '', name, flags=re.I)
        name = unicodedata.normalize('NFC', ' '.join(name.split()))
        key = name.casefold()
        if not key or key in {'chưa có thông tin', 'không rõ'}:
            continue
        amount = Decimal(match.group(2)) if match else None
        if key in counts and counts[key] != amount:
            return []
        counts[key] = amount
        labels.setdefault(key, name)
    if len(counts) == 1 and next(iter(counts.values())) is None:
        counts[next(iter(counts))] = quantity
    if any(value is None for value in counts.values()):
        return []
    if sum(counts.values()) > quantity:
        return []
    return [(labels[key], count) for key, count in counts.items() if count > 0]


def doctor_breakdown(entries):
    doctors = {}
    details = {}
    seen = set()
    duplicate_count = 0
    unassigned = {'qty': 0, 'gross': 0, 'records': 0}
    for entry in entries:
        row = entry['row']
        if row.get('status') != 'HOANTHANH' or row.get('in_snapshot') != 1:
            continue
        signature = json.dumps({k: v for k, v in row.items() if k != 'ingested_at'}, sort_keys=True, ensure_ascii=False)
        if signature in seen:
            duplicate_count += 1
            continue
        seen.add(signature)
        quantity = Decimal(str(row.get('completed_qty') or 0))
        if quantity <= 0:
            continue
        raw_name = row.get('clinical_doctor') or row.get('ordering_doctor_name') or row.get('ordering_doctor_id')
        allocations = doctor_counts(raw_name, quantity)
        gross = int(row.get('completed_gross_vnd') or 0)
        net = row.get('completed_net_vnd')
        assigned_qty = sum((count for _, count in allocations), Decimal(0))
        remaining_gross = gross
        remaining_net = int(net) if net is not None else None
        for position, (name, count) in enumerate(allocations):
            last_full_share = position == len(allocations) - 1 and assigned_qty == quantity
            part_gross = remaining_gross if last_full_share else int(Decimal(gross) * count / quantity)
            part_net = None if net is None else (remaining_net if last_full_share else int(Decimal(str(net)) * count / quantity))
            remaining_gross -= part_gross
            if part_net is not None:
                remaining_net -= part_net
            key = name.casefold()
            item = doctors.setdefault(key, {'name': name, 'qty': 0, 'gross': 0, 'net': 0, 'missing': 0})
            item['qty'] += float(count)
            item['gross'] += part_gross
            item['net'] += part_net or 0
            item['missing'] += part_net is None
            details.setdefault(item['name'], []).append({'index': entry['index'], 'qty': float(count), 'gross': part_gross, 'net': part_net})
        if assigned_qty < quantity:
            unassigned['qty'] += float(quantity - assigned_qty)
            unassigned['gross'] += remaining_gross
            unassigned['records'] += 1
    return {'doctors': sorted(doctors.values(), key=lambda item: (-item['gross'], item['name'])),
            'details': details, 'unassigned': unassigned, 'duplicateCount': duplicate_count}
