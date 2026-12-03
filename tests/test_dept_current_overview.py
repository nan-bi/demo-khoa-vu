import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend/python'))
from dept_current_overview import current_overview

SEED = json.loads((ROOT / 'tests/fixtures/seed.json').read_text(encoding='utf-8'))
CATALOG = [{'code': row['Mã dịch vụ mô phỏng'], 'name': row['Tên đơn vị dịch vụ mô phỏng'],
            'group': row['Nhóm'], 'dept': row['Khoa thực hiện mô phỏng']} for row in SEED['DANH_MUC_DV']]


class DeptCurrentOverviewTests(unittest.TestCase):
    def test_kpi_totals_do_not_invent_completed_service_counts(self):
        record = {'from': '2026-11-16', 'to': '2026-11-21', 'periodLabel': '16-21 Nov',
                  'totalRevenue': 165000000, 'dtNgoaiTru': 100000000, 'dtNoiTru': 20000000,
                  'dtSktq': 30000000, 'dtUpsale': 5000000, 'dtCkKhac': 10000000}
        result = current_overview({'dateRange': ['2026-11-16', '2026-11-22'], 'records': [record],
                                  'rows': [{'service_code': 'DK-NGOAI-TRU', 'completed_qty': 1,
                                            'completed_at': '2026-11-21'}], 'catalog': CATALOG})
        self.assertEqual(result['totalRevenue'], 165000000)
        self.assertIsNone(result['completedQty'])
        self.assertIsNone(result['netRevenue'])
        self.assertEqual(len(result['chart']), 5)
        self.assertEqual(sum(item['gross'] for item in result['chart']), 165000000)
        self.assertEqual(result['details']['dtNgoaiTru'][0]['gross'], 100000000)

    def test_service_details_supply_real_completed_counts_and_click_details(self):
        row = next(dict(row) for row in SEED['CANONICAL'] if row['status'] == 'HOANTHANH')
        row.update(ordered_at='2026-11-16', completed_at='2026-11-21', in_snapshot=1,
                   price_mode='MUALE', quantity=2, completed_qty=2, unit_price_vnd=100000,
                   gross_order_vnd=200000, completed_gross_vnd=200000, discount_known=0,
                   completed_net_vnd=None, discount_vnd=None, package_allocation_vnd=None, package_id=None)
        result = current_overview({'dateRange': ['2026-11-16', '2026-11-22'], 'records': [],
                                  'rows': [row], 'catalog': CATALOG})
        self.assertEqual(result['issueCount'], 0)
        self.assertEqual(result['completedQty'], 2)
        self.assertEqual(result['totalRevenue'], 200000)
        self.assertIsNone(result['netRevenue'])
        self.assertEqual(result['details'][row['service_code']][0]['qty'], 2)
        self.assertIsNone(result['table'][0]['net'])

    def test_outside_period_is_empty(self):
        result = current_overview({'dateRange': ['2026-12-01', '2026-12-07'], 'rows': [], 'catalog': CATALOG,
                                  'records': [{'from': '2026-11-16', 'to': '2026-11-21'}]})
        self.assertIsNone(result['totalRevenue'])
        self.assertEqual(result['chart'], [])


if __name__ == '__main__':
    unittest.main()
