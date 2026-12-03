import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend/python'))
from calculation_breakdown import breakdown


def row(code='SA', qty=1, price=100, gross=100, **fields):
    return dict(status='HOANTHANH', in_snapshot=1, service_code=code, service_name=code,
                completed_qty=qty, unit_price_vnd=price, completed_gross_vnd=gross, **fields)


class CalculationBreakdownTests(unittest.TestCase):
    def test_quantity_price_and_partial_net_totals(self):
        result = breakdown([row(qty=3, gross=300, completed_net_vnd=250, discount_known=1, discount_vnd=50),
                            row(qty=2, gross=200, completed_net_vnd=None)])
        self.assertEqual(result['qty'], 5)
        self.assertEqual(result['gross'], 500)
        self.assertEqual(result['net'], 250)
        self.assertEqual(result['missingNet'], 1)
        self.assertEqual(result['services'][0]['formula'], '5 × 100 = 500 VND')
        self.assertEqual(result['services'][0]['lines'][0]['netFormula'], '300 − 50 = 250 VND')

    def test_different_prices_are_shown_as_separate_terms(self):
        result = breakdown([row(qty=1, price=690000, gross=690000),row(qty=2, price=330000, gross=660000)])
        self.assertEqual(result['services'][0]['formula'], '1 × 690.000 + 2 × 330.000 = 1.350.000 VND')

    def test_inpatient_uses_source_amounts_and_mismatch_is_not_overwritten(self):
        result = breakdown([row(code='NOI-TRU-VU', price=50000000, gross=50000000),
                            row(code='NOI-TRU-VU', price=102964503, gross=102964503),
                            row(gross=101)])
        inpatient = result['services'][0]
        self.assertEqual(inpatient['qty'], 2)
        self.assertEqual(inpatient['gross'], 152964503)
        self.assertIn('cộng thành tiền nguồn', inpatient['formula'])
        self.assertNotIn('×', inpatient['formula'])
        self.assertIn('cần đối chiếu chênh lệch', result['services'][1]['lines'][0]['formula'])
        self.assertEqual(result['gross'], 152964604)

    def test_package_zero_and_aggregate_counts(self):
        package = breakdown([row(gross=100, price_mode='TRONGGOI', package_allocation_vnd=60, completed_net_vnd=60)])
        self.assertEqual(package['services'][0]['lines'][0]['netFormula'], 'Phân bổ gói: 60 VND')
        free = breakdown([row(price=0, gross=0, completed_net_vnd=0, discount_known=1, discount_vnd=0)])
        self.assertEqual(free['net'], 0)
        source = breakdown([row(code='DK-NGOAI-TRU', gross=5000)])
        self.assertIsNone(source['qty'])
        self.assertIsNone(source['net'])


if __name__ == '__main__':
    unittest.main()
