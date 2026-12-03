"""Explain recorded totals without replacing source financial values."""
from decimal import Decimal
from data_rules import number, sum_money, sum_quantity
from revenue_engine import numeric


def source_number(value):
    return number(value) if numeric(value) else None


def fmt(value):
    text = format(Decimal(str(value)), ',f').rstrip('0').rstrip('.') if '.' in str(value) else format(Decimal(str(value)), ',f')
    return text.replace(',', '|').replace('.', ',').replace('|', '.')


def breakdown(rows):
    groups = {}
    for index, row in enumerate(rows):
        if row.get('status') != 'HOANTHANH' or number(row.get('in_snapshot')) != 1:
            continue
        gross = source_number(row.get('completed_gross_vnd'))
        if gross is None:
            continue
        code = row.get('service_code') or 'SOURCE'
        aggregate = code == 'NOI-TRU-VU' or code.startswith('DK-') or row.get('source_is_aggregate')
        qty = None if aggregate else source_number(row.get('completed_qty'))
        price = None if aggregate else source_number(row.get('unit_price_vnd'))
        product = Decimal(str(qty)) * Decimal(str(price)) if qty is not None and price is not None else None
        if product is not None and product == Decimal(str(gross)):
            formula = f'{fmt(qty)} × {fmt(price)} = {fmt(gross)} VND'
        else:
            formula = f'Thành tiền {"nội trú " if code == "NOI-TRU-VU" else ""}từ nguồn: {fmt(gross)} VND'
            if product is not None:
                formula += f' (giá × số lượng = {fmt(product)} VND; cần đối chiếu chênh lệch)'
        net = source_number(row.get('completed_net_vnd'))
        net_formula = None
        discount = source_number(row.get('discount_vnd'))
        allocation = source_number(row.get('package_allocation_vnd'))
        if net is not None:
            if row.get('price_mode') == 'TRONGGOI' and allocation == net:
                net_formula = f'Phân bổ gói: {fmt(net)} VND'
            elif number(row.get('discount_known')) == 1 and discount is not None and gross - discount == net:
                net_formula = f'{fmt(gross)} − {fmt(discount)} = {fmt(net)} VND'
            else:
                net_formula = f'Sau giảm đã ghi trong nguồn: {fmt(net)} VND'
        item = groups.setdefault(code, {'code': code, 'name': row.get('service_name') or code, 'lines': []})
        item['lines'].append({'key': index, 'qty': None if code.startswith('DK-') or row.get('source_is_aggregate') else source_number(row.get('completed_qty')), 'price': price,
                              'gross': gross, 'net': net, 'formula': formula, 'netFormula': net_formula,
                              'unitCalculation': product is not None and product == Decimal(str(gross)),
                              'source': row.get('source_file'), 'sheet': row.get('source_sheet'),
                              'sourceRow': row.get('source_row'), 'aggregate': bool(aggregate)})
    result = []
    for item in groups.values():
        lines = item['lines']
        gross = sum_money(line['gross'] for line in lines)
        quantity = sum_quantity(line['qty'] for line in lines if line['qty'] is not None) if any(line['qty'] is not None for line in lines) else None
        net_lines = [line for line in lines if line['net'] is not None]
        if all(line['unitCalculation'] for line in lines):
            prices = {}
            for line in lines:
                prices.setdefault(line['price'], []).append(line['qty'])
            terms = [f'{fmt(sum_quantity(quantities))} × {fmt(price)}' for price, quantities in prices.items()]
            formula = ' + '.join(terms) + f' = {fmt(gross)} VND'
        else:
            formula = ' + '.join(fmt(line['gross']) for line in lines) + f' = {fmt(gross)} VND (cộng thành tiền nguồn)'
        result.append(dict(item, qty=quantity, gross=gross, net=sum_money(line['net'] for line in net_lines) if net_lines else None,
                           missingNet=len(lines)-len(net_lines), formula=formula))
    result.sort(key=lambda item: -item['gross'])
    all_lines = [line for item in result for line in item['lines']]
    known = [line for line in all_lines if line['net'] is not None]
    return {'services': result, 'qty': sum_quantity(line['qty'] for line in all_lines if line['qty'] is not None) if any(line['qty'] is not None for line in all_lines) else None,
            'gross': sum_money(line['gross'] for line in all_lines),
            'net': sum_money(line['net'] for line in known) if known else None,
            'missingNet': len(all_lines)-len(known), 'records': len(all_lines),
            'aggregateSourcesOnly': bool(all_lines) and all(line['aggregate'] and line['qty'] is None for line in all_lines)}
