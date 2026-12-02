"""Single authoritative service & tariff memory resolver across Excel, CSV, CANONICAL, and OCR."""
import json
import math
import re
import unicodedata
from pathlib import Path

from data_rules import gross_amount, integer, normalize_date, number

_SHARED_DATA = Path(__file__).resolve().parents[2] / 'shared' / 'data'


def header_key(value):
    text = ''.join(c for c in unicodedata.normalize('NFD', str(value or '').strip().lower()) if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', text.replace('đ', 'd')).strip()


try:
    FIXED_SHEET_SERVICES = json.loads((_SHARED_DATA / 'fixedSheetServices.json').read_text(encoding='utf-8'))
except OSError:
    FIXED_SHEET_SERVICES = []

try:
    CALCULATION_MEMORY_SPEC = json.loads((_SHARED_DATA / 'serviceCalculationMemory.json').read_text(encoding='utf-8'))
except OSError:
    CALCULATION_MEMORY_SPEC = {'version': 'CALC-MEMORY-1', 'families': []}

FIXED_BY_CODE = {str(s['code']).strip(): s for s in FIXED_SHEET_SERVICES if s.get('code')}
FIXED_BY_CODE_NORM = {
    str(s['code']).strip().rstrip('0').rstrip('.') if '.' in str(s['code']) and re.fullmatch(r'\d+\.\d+', str(s['code']).strip()) else str(s['code']).strip().upper(): s
    for s in FIXED_SHEET_SERVICES if s.get('code')
}
FIXED_BY_NAME = {}
for _s in FIXED_SHEET_SERVICES:
    _nk = header_key(_s.get('name', ''))
    if not _nk:
        continue
    _existing = FIXED_BY_NAME.get(_nk)
    if (
        _existing is None
        or (str(_existing.get('code', '')).startswith('DV-') and not str(_s.get('code', '')).startswith('DV-'))
        or ((_existing.get('price') or 0) <= 0 < (_s.get('price') or 0))
    ):
        FIXED_BY_NAME[_nk] = _s

VARIABLE_PRICE_CODES = {
    'NOI-TRU-VU', 'XN-MAU', 'CHI-DINH-KHAC',
    'DK-NGOAI-TRU', 'DK-NOI-TRU', 'DK-SKTQ', 'DK-UPSALE', 'DK-CK-KHAC', 'DK-TONG-HOP',
}

SHORTHAND_SERVICE_CODES = {
    'xquang 3d 2 ben': 'FA.05.0098',
    'xquang3d': 'FA.05.0098',
    'xquang 3d': 'FA.05.0098',
    'xq 3d 2 ben': 'FA.05.0098',
    'xq3d': 'FA.05.0098',
    'xquang 3d 1 ben': 'FA.05.0097',
    'xq 3d 1 ben': 'FA.05.0097',
    'xquang 2d 2 ben': 'FA.05.0055',
    'xquang2d': 'FA.05.0055',
    'xquang 2d': 'FA.05.0055',
    'xq 2d 2 ben': 'FA.05.0055',
    'xq2d': 'FA.05.0055',
    'xquang 2d 1 ben': 'FA.05.0077',
    'xq 2d 1 ben': 'FA.05.0077',
    'sieu am vu 2 ben': 'FA.04.0027',
    'sieu am vu': 'FA.04.0027',
    'sieu am': 'FA.04.0027',
    'sieu am vu 1 ben': 'FA.04.0126',
    'vi mach 1 ben': 'FA.04.0144',
    'vi mach 2 ben': 'FA.04.0145',
    'dhm 1 ben': 'FA.04.0142',
    'dhm 2 ben': 'FA.04.0143',
    'sieu am dan hoi mo bo sung tuyen vu hai ben': 'FA.04.0143',
    'mri thuong': 'FA.01.0013',
    'mri': 'FA.01.0013',
    'mri sang loc': 'FA.01.0066',
    'cnb': 'E03.0348',
    'cnb sinh thiet kim': 'E03.0348',
    'cnb sinh thiet kim kim loi': 'E03.0348',
    'fna': 'E39.0194',
    'fna tuyen vu': 'E39.0194',
    'fna choc tb': 'E39.0194',
    'fna tuyen vu choc tb': 'E39.0194',
    'fna tuyen vu choc te bao': 'E39.0194',
    'xntb': '25.1',
    'vabb': 'FA.06.0162',
    'vabb hut u chan khong': 'FA.06.0162',
    'vae': 'E39.0195',
    'vae cat u vu lanh tinh': 'E39.0195',
    'cas': 'E39.0196',
    'cas tiem xo diet nang': 'E39.0196',
    'cem': 'FA.05.0116',
    'cem xquang co tiem thuoc can quang': 'FA.05.0116',
    'slut 1': 'SL.08.0240',
    'slut 2': 'SL.08.0241',
    'slut 3': 'SL.08.0242',
    'slut 4': 'SL.08.0243',
    'nuoi cay vi khuan': '24.5098',
    'hmmd s100': '25.6182',
    'sieu am tuyen giap': 'FA.04.0001',
}


def infer_service_group(name='', code=''):
    text = header_key(f'{code} {name}')
    if 'kham' in text or 'hoi chan' in text:
        return 'Khám vú'
    if 'sieu am' in text or 'vi mach' in text or 'dhm' in text or 'dan hoi mo' in text:
        return 'Siêu âm vú'
    if 'x quang' in text or 'xquang' in text or 'nhu anh' in text or 'mammogra' in text or 'tomosynthesis' in text or 'cem' in text:
        return 'X-quang vú'
    if 'mri' in text or 'cong huong tu' in text:
        return 'MRI vú'
    if 'sinh thiet' in text or 'choc hut' in text or 'hut chan khong' in text or 'vabb' in text or 'cnb' in text or 'fna' in text or 'vae' in text:
        return 'Sinh thiết'
    if 'phau thuat' in text or 'tao hinh' in text or 'cat bo' in text:
        return 'Phẫu thuật'
    if 'giai phau benh' in text or 'mo benh hoc' in text or 'hoa mo' in text or 'dual ish' in text:
        return 'Giải phẫu bệnh'
    if 'xet nghiem' in text or 'di truyen' in text or 'brca' in text or 'xn mau' in text:
        return 'Xét nghiệm'
    return 'Dịch vụ khác'


def infer_service_kind(name='', code=''):
    text = header_key(f'{code} {name}')
    if 'kham' in text or 'hoi chan' in text:
        return 'EXAM'
    if 'sieu am' in text or 'vi mach' in text or 'dhm' in text or 'dan hoi mo' in text:
        return 'US'
    if 'x quang' in text or 'xquang' in text or 'nhu anh' in text or 'mammogra' in text or 'tomosynthesis' in text:
        return 'XR3' if ('3d' in text or 'tomosynthesis' in text) else 'XR2'
    return 'OTHER'


def build_known_service_memory(state=None, catalog=None):
    """Build unified known service & tariff memory from catalog, fixed services,
    additionalServices, learnedServices, completed rows, and explicit RETAIL rates."""
    state = state if isinstance(state, dict) else {}
    catalog = catalog if isinstance(catalog, list) else []
    sc = state.get('serviceCalculation') if isinstance(state.get('serviceCalculation'), dict) else {}
    by_code = {}

    def upsert(item, overwrite_price=False):
        if not isinstance(item, dict):
            return
        code = str(item.get('code') or '').strip()
        if not code:
            return
        raw_p = (
            item.get('price')
            if item.get('price') is not None
            else (item.get('unitPrice') if item.get('unitPrice') is not None else item.get('unit_price_vnd'))
        )
        p_num = number(raw_p)
        valid_price = int(round(p_num)) if p_num is not None and math.isfinite(p_num) and p_num > 0 else 0
        prev = by_code.get(code)
        if prev is None:
            by_code[code] = {
                'code': code,
                'name': str(item.get('name') or item.get('service_name') or code).strip(),
                'group': str(item.get('group') or 'Dịch vụ khác').strip(),
                'dept': str(item.get('dept') or item.get('performing_dept') or 'VU').strip(),
                'price': valid_price,
                'kind': str(item.get('kind') or 'OTHER').strip(),
            }
        else:
            if valid_price > 0 and (overwrite_price or not prev['price']):
                prev['price'] = valid_price
            if item.get('name') and (not prev['name'] or prev['name'] == prev['code']):
                prev['name'] = str(item['name']).strip()
            if item.get('group') and prev['group'] == 'Dịch vụ khác':
                prev['group'] = str(item['group']).strip()
            if item.get('dept'):
                prev['dept'] = str(item['dept']).strip()
            if item.get('kind') and prev['kind'] == 'OTHER':
                prev['kind'] = str(item['kind']).strip()

    for item in catalog:
        if isinstance(item, dict) and not str(item.get('code') or '').startswith('SYN-'):
            upsert(item, False)
    for item in FIXED_SHEET_SERVICES:
        upsert(item, True)
    for item in sc.get('additionalServices') or []:
        if isinstance(item, dict) and not str(item.get('code') or '').startswith('SYN-'):
            upsert(item, True)

    for learned_raw in (sc.get('learnedServices'), state.get('learnedServices')):
        learned_items = learned_raw.values() if isinstance(learned_raw, dict) else (learned_raw if isinstance(learned_raw, list) else [])
        for item in learned_items:
            if isinstance(item, dict) and not str(item.get('code') or '').startswith('SYN-'):
                upsert(item, True)

    fixed_priced_codes = {str(s['code']).strip() for s in FIXED_SHEET_SERVICES if s.get('code') and (number(s.get('price')) or 0) > 0}
    service_kinds = sc.get('serviceKinds') if isinstance(sc.get('serviceKinds'), dict) else {}
    for row in state.get('rows') or []:
        if not isinstance(row, dict) or row.get('status') != 'HOANTHANH':
            continue
        code = str(row.get('service_code') or '').strip()
        if not code or code.startswith('SYN-') or code in VARIABLE_PRICE_CODES:
            continue
        p = number(row.get('unit_price_vnd'))
        if p is not None and math.isfinite(p) and p > 0:
            upsert({
                'code': code,
                'name': row.get('service_name') or code,
                'dept': row.get('performing_dept') or 'VU',
                'price': p,
                'kind': service_kinds.get(code) or 'OTHER',
            }, code not in fixed_priced_codes)

    rates = sc.get('rates') if isinstance(sc.get('rates'), dict) else {}
    for code, bucket_rates in rates.items():
        if not isinstance(bucket_rates, dict) or str(code).startswith('SYN-'):
            continue
        retail = number(bucket_rates.get('RETAIL'))
        if bucket_rates.get('RETAIL') is not None and retail is not None and math.isfinite(retail) and retail > 0:
            upsert({'code': str(code).strip(), 'price': retail}, True)

    return list(by_code.values())


def build_state_price_memory(state=None, catalog=None):
    return {
        item['code']: int(item['price'])
        for item in build_known_service_memory(state, catalog)
        if item.get('code') and not item['code'].startswith('SYN-') and item['code'] not in VARIABLE_PRICE_CODES and int(item.get('price') or 0) > 0
    }


def build_dynamic_lookup(known_services=None, state=None, catalog=None):
    by_code = dict(FIXED_BY_CODE)
    by_norm = dict(FIXED_BY_CODE_NORM)
    by_name = dict(FIXED_BY_NAME)
    items = known_services if isinstance(known_services, list) else (build_known_service_memory(state, catalog) if (state is not None or catalog is not None) else [])
    for s in items[:5000]:
        if not isinstance(s, dict) or not s.get('code'):
            continue
        cs = str(s['code']).strip()
        if not cs or cs.startswith('SYN-'):
            continue
        p_num = number(s.get('price'))
        price = int(round(p_num)) if p_num is not None and math.isfinite(p_num) and p_num > 0 else 0
        entry = {
            'code': cs,
            'name': str(s.get('name') or cs).strip(),
            'group': str(s.get('group') or infer_service_group(s.get('name', ''), cs)).strip(),
            'dept': str(s.get('dept') or 'VU').strip(),
            'price': price or (by_code.get(cs, {}).get('price') or 0),
            'kind': str(s.get('kind') or infer_service_kind(s.get('name', ''), cs)).strip(),
        }
        by_code[cs] = entry
        norm_k = cs.rstrip('0').rstrip('.') if '.' in cs and re.fullmatch(r'\d+\.\d+', cs) else cs.upper()
        by_norm[norm_k] = entry
        nk = header_key(entry['name'])
        if nk and (nk not in by_name or entry['price'] > 0):
            by_name[nk] = entry
    return by_code, by_norm, by_name


def lookup_fixed_service(code=None, name=None, section='MAIN', dyn_lookup=None):
    by_code, by_norm, by_name = dyn_lookup if dyn_lookup is not None else (FIXED_BY_CODE, FIXED_BY_CODE_NORM, FIXED_BY_NAME)
    for raw_n in (name, code):
        if not raw_n:
            continue
        nk = header_key(raw_n)
        if nk == 'xquang':
            target_code = 'FA.05.0098' if section == 'UPSALE' else 'FA.05.0055'
            if target_code in by_code:
                return by_code[target_code]
        if nk in SHORTHAND_SERVICE_CODES and SHORTHAND_SERVICE_CODES[nk] in by_code:
            return by_code[SHORTHAND_SERVICE_CODES[nk]]
    if code is not None:
        cs = str(code).replace('\xa0', ' ').strip()
        if cs:
            if cs in by_code and (by_code[cs].get('price') or 0) > 0:
                return by_code[cs]
            if cs.upper() in by_norm and (by_norm[cs.upper()].get('price') or 0) > 0:
                return by_norm[cs.upper()]
            if re.fullmatch(r'\d+\.\d+', cs):
                trimmed = cs.rstrip('0').rstrip('.')
                if trimmed in by_norm:
                    return by_norm[trimmed]
    for raw_n in (name, code):
        if not raw_n:
            continue
        nk = header_key(raw_n)
        if nk and nk in by_name:
            return by_name[nk]
    return None


def normalize_incoming(row, price_memory=None):
    result = dict(row)
    for key in ['ordered_at', 'completed_at', 'ingested_at']:
        result[key] = normalize_date(row.get(key))
    order_id = row.get('order_id')
    if result.get('his_order_id') is None and order_id and not re.match(r'^(SYN-|SIM-|LOCAL-)', str(order_id)) and not number(row.get('is_synthetic')):
        result['his_order_id'] = order_id
    code = str(result.get('service_code') or '').strip()
    if result.get('unit_price_vnd') in (None, '') and price_memory and code in price_memory:
        result['unit_price_vnd'] = price_memory[code]
    if row.get('status') == 'HOANTHANH':
        try:
            if result.get('completed_gross_vnd') in (None, ''):
                result['completed_gross_vnd'] = gross_amount(result.get('completed_qty'), result.get('unit_price_vnd'))
            if result.get('gross_order_vnd') in (None, '') and result.get('quantity') is not None and result.get('unit_price_vnd') is not None:
                result['gross_order_vnd'] = gross_amount(result.get('quantity'), result.get('unit_price_vnd'))
        except ValueError:
            pass
        if result.get('completed_net_vnd') is None and number(result.get('discount_known')) == 1:
            if result.get('price_mode') == 'TRONGGOI' and integer(result.get('package_allocation_vnd')):
                result['completed_net_vnd'] = int(number(result['package_allocation_vnd']))
            elif result.get('price_mode') in ['MUALE', 'THEMNGOAIGOI'] and integer(result.get('completed_gross_vnd')) and integer(result.get('discount_vnd')):
                result['completed_net_vnd'] = int(number(result['completed_gross_vnd'])) - int(number(result['discount_vnd']))
    return result
