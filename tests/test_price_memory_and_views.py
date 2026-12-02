"""Unit tests for unified price_memory.py and dashboard_view.py endpoints."""
import base64
import io
import json
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend' / 'python'))

from classification import breast_aggregate, finance_routes
from dashboard_view import apply_data_edit, calculation_view, overview_bundle
from department_revenue import department_revenue
from ingestion import ingest_file
from price_memory import CALCULATION_MEMORY_SPEC, build_known_service_memory

GOLDEN = json.loads((ROOT / 'tests' / 'fixtures' / 'python-phase2-golden.json').read_text(encoding='utf-8'))


def make_price_free_xlsx(rows, sheet_name='10.08-15.08.2026'):
    from openpyxl import Workbook
    wb = Workbook()
    ws = wb.active
    ws.title = sheet_name
    ws.append(['Dịch vụ', 'Số lượng'])
    for name, qty in rows:
        ws.append([name, qty])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


class UnifiedPriceMemoryAndDashboardViews(unittest.TestCase):
    def test_price_memory_unifies_families_learned_services_and_backfills_price_free_sheet(self):
        self.assertGreaterEqual(len(CALCULATION_MEMORY_SPEC.get('families') or []), 10)
        state = {
            'rows': GOLDEN['aggregate']['completed'],
            'serviceCalculation': {
                'learnedServices': {
                    'VU_LEARNED_TEST': {
                        'code': 'VU_LEARNED_TEST',
                        'name': 'Sinh thiết vú tự học kiểm thử',
                        'group': 'Sinh thiết',
                        'dept': 'VU',
                        'price': 3200000,
                    }
                }
            },
        }
        mem = build_known_service_memory(state, GOLDEN['catalog'])
        by_code = {m['code']: m for m in mem}
        self.assertIn('VU_LEARNED_TEST', by_code)
        self.assertEqual(by_code['VU_LEARNED_TEST']['price'], 3200000)

        xlsx_bytes = make_price_free_xlsx([('Sinh thiết vú tự học kiểm thử', 2)])
        ingested = ingest_file({
            'name': 'price-free-test.xlsx',
            'analyzeAll': True,
            'content': base64.b64encode(xlsx_bytes).decode('ascii'),
            'knownServices': mem,
        })
        self.assertEqual(len(ingested['rows']), 1)
        row = ingested['rows'][0]
        self.assertEqual(row['service_code'], 'VU_LEARNED_TEST')
        self.assertEqual(row['unit_price_vnd'], 3200000)
        self.assertEqual(row['completed_gross_vnd'], 6400000)

    def test_overview_bundle_matches_canonical_breast_and_department_calculations(self):
        rows = GOLDEN['aggregate']['completed']
        out = overview_bundle({
            'rows': rows,
            'catalog': GOLDEN['catalog'],
            'from': GOLDEN['from'],
            'toExclusive': GOLDEN['to'],
            'config': {},
            'perfFilter': 'ALL',
        })
        expected_stats = breast_aggregate(rows, GOLDEN['catalog'], GOLDEN['from'], GOLDEN['to'], {})
        expected_dept = department_revenue(out['periodAgg']['completed'], {})
        expected_routes = finance_routes(expected_stats['completed'], {})

        self.assertEqual(out['stats']['gross'], expected_stats['gross'])
        self.assertEqual(out['stats']['net'], expected_stats['net'])
        self.assertEqual(out['stats']['qty'], expected_stats['qty'])
        self.assertEqual(out['stats']['classification'], expected_stats['classification'])
        self.assertEqual(out['deptOverview'], expected_dept)
        self.assertEqual(out['financeRoutes'], expected_routes)

    def test_calculation_view_and_apply_edit_enforce_python_rules(self):
        rows = GOLDEN['aggregate']['completed']
        view = calculation_view({
            'completed': rows,
            'allRows': rows,
            'catalog': GOLDEN['catalog'],
            'config': {},
            'department': 'ORDERING_VU',
        })
        self.assertIn('result', view)
        self.assertIn('performingComparison', view)

        state = {'version': 1, 'revision': 0, 'rows': [dict(rows[0])], 'excluded': [], 'dataEdits': []}
        updated = apply_data_edit({
            'state': state,
            'index': 0,
            'expectedRevision': 0,
            'patch': {'unit_price_vnd': 1500000},
            'reason': 'Đối soát bảng giá chuẩn Python',
            'actor': 'Nhập / đối soát',
            'catalog': GOLDEN['catalog'],
        })
        self.assertEqual(updated['rows'][0]['unit_price_vnd'], 1500000)
        self.assertEqual(
            updated['rows'][0]['completed_gross_vnd'],
            int(updated['rows'][0]['completed_qty'] * 1500000),
        )
        self.assertEqual(len(updated['dataEdits']), 1)


if __name__ == '__main__':
    unittest.main()
