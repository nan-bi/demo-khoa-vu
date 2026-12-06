from copy import deepcopy
from datetime import date
from decimal import Decimal
from uuid import UUID

from classification import resolve_dept
from data_rules import business_date, validate
from revenue_engine import DEFAULT_KINDS, gross_amount, integer, scaled_quantity
from service_catalog import extend_catalog


def append_service(state, entry, catalog, expected_revision):
    if state.get('report'):
        raise ValueError('Mở lại nhập liệu trước khi bổ sung dịch vụ.')
    if expected_revision != state.get('revision'):
        raise ValueError('Dữ liệu đã thay đổi. Mở lại phần bổ sung trước khi lưu.')
    if not isinstance(entry, dict):
        raise ValueError('Thông tin dịch vụ bổ sung không hợp lệ.')
    entry = deepcopy(entry)
    allowed = {'id', 'code', 'name', 'price', 'quantity', 'orderingDept', 'performingDept', 'source', 'from', 'to'}
    if set(entry) != allowed:
        raise ValueError('Thông tin dịch vụ bổ sung chưa đầy đủ.')
    try:
        entry_id = str(UUID(entry['id']))
        start, end = date.fromisoformat(entry['from']), date.fromisoformat(entry['to'])
    except (ValueError, TypeError, AttributeError):
        raise ValueError('Mã lần bổ sung hoặc tuần đang xem không hợp lệ.')
    if start > end or start - date.resolution * start.weekday() != end - date.resolution * end.weekday():
        raise ValueError('Chọn một tuần cụ thể để bổ sung dịch vụ.')
    source = entry['source']
    if not isinstance(source, dict) or set(source) != {'file', 'sheet', 'hash'}:
        raise ValueError('Chọn đúng file và sheet tuần trước khi bổ sung.')
    source_rows = [row for row in state['rows'] if row.get('source_file') == source['file']
                   and (row.get('source_sheet') or '') == source['sheet']
                   and (row.get('source_file_hash') or '') == source['hash']]
    if not any((business_date(row.get('ordered_at')) or '') <= entry['to']
               and (business_date(row.get('completed_at')) or business_date(row.get('ordered_at')) or '') >= entry['from']
               for row in source_rows):
        raise ValueError('Sheet nguồn không có dữ liệu thuộc tuần đang xem.')
    for key in ['code', 'name']:
        if not isinstance(entry[key], str) or not entry[key].strip() or len(entry[key].strip()) > 300:
            raise ValueError('Nhập mã và tên dịch vụ, tối đa 300 ký tự.')
        entry[key] = entry[key].strip()
    if entry['code'] in ['NOI-TRU-VU', 'DK-NOI-TRU', 'XN-MAU', 'CHI-DINH-KHAC'] or entry['code'].startswith('DK-'):
        raise ValueError('Dùng mã dịch vụ cụ thể, không dùng mã tổng hợp doanh thu.')
    if not integer(entry['price']) or Decimal(str(entry['price'])) < 0:
        raise ValueError('Đơn giá phải là số nguyên VND không âm.')
    if scaled_quantity(entry['quantity']) <= 0:
        raise ValueError('Số lượng phải lớn hơn 0.')
    for key in ['orderingDept', 'performingDept']:
        resolved = resolve_dept(entry[key])
        if not resolved:
            raise ValueError('Chọn khoa chỉ định và khoa thực hiện hợp lệ.')
        entry[key] = resolved
    if 'VU' not in [entry['orderingDept'], entry['performingDept']]:
        raise ValueError('Dịch vụ bổ sung phải do Khoa Một chỉ định hoặc thực hiện.')
    quantity = Decimal(str(entry['quantity']))
    entry.update(id=entry_id, price=int(Decimal(str(entry['price']))), quantity=int(quantity) if quantity == quantity.to_integral_value() else format(quantity.normalize(), 'f'))
    order_id = 'SUP-' + entry_id
    if any(row.get('order_id') == order_id for row in state['rows']):
        raise ValueError('Lần bổ sung này đã được lưu, không cộng thêm lần nữa.')
    for existing in state['rows']:
        previous = existing.get('supplemental_entry') or {}
        if previous and all(previous.get(key) == value for key, value in entry.items() if key != 'id'):
            raise ValueError('Dịch vụ này đã được bổ sung với cùng đơn giá và số lượng trong tuần. Kiểm tra bảng dữ liệu trước khi bổ sung tiếp.')
    full_catalog = extend_catalog(catalog, state.get('serviceCalculation'))
    known = next((item for item in full_catalog if item['code'] == entry['code']), None)
    if known and ' '.join(known['name'].casefold().split()) != ' '.join(entry['name'].casefold().split()):
        raise ValueError('Mã dịch vụ đã có tên khác trong danh mục. Chọn đúng mã hoặc dùng mã mới.')
    next_state = deepcopy(state)
    if not known:
        config = next_state.setdefault('serviceCalculation', {})
        if config is None:
            config = next_state['serviceCalculation'] = {}
        before = deepcopy(state.get('serviceCalculation'))
        config.setdefault('packageTypes', {})
        config.setdefault('serviceKinds', dict(DEFAULT_KINDS))
        known = dict(code=entry['code'], name=entry['name'], group='Dịch vụ khác', dept=entry['performingDept'], price=entry['price'])
        config.setdefault('additionalServices', []).append(known)
        next_state.setdefault('calculationHistory', []).insert(0, dict(reason='Bổ sung dịch vụ ' + entry['code'], before=before, after=deepcopy(config)))
    amount = gross_amount(entry['quantity'], entry['price'])
    row = dict(order_id=order_id, patient_id='SUMMARY-SUP-' + entry_id, visit_id='WK-SUP-' + entry_id,
               service_code=entry['code'], service_name=entry['name'], group=known['group'],
               quantity=entry['quantity'], completed_qty=entry['quantity'], unit_price_vnd=entry['price'],
               gross_order_vnd=amount, completed_gross_vnd=amount, completed_net_vnd=None, net_order_vnd=None,
               discount_known=0, discount_vnd=None, price_mode='MUALE', package_id=None,
               status='HOANTHANH', in_snapshot=1, ordered_at=entry['from'], completed_at=entry['to'],
               ordering_dept=entry['orderingDept'], performing_dept=entry['performingDept'],
               source_file=source['file'], source_sheet=source['sheet'], source_file_hash=source['hash'],
               source_row=None, source_kind='SUPPLEMENTAL', supplemental_entry=entry)
    check = validate([row], extend_catalog(catalog, next_state.get('serviceCalculation')))
    if check['issues']:
        raise ValueError('; '.join(check['issues'][0]['reasons']))
    next_state['rows'].append(row)
    return next_state
