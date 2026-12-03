import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend/python'))
from doctor_breakdown import doctor_breakdown


def entry(index, doctors, qty, gross):
    return {'index': index, 'row': {'order_id': f'ROW-{index}', 'status': 'HOANTHANH',
            'in_snapshot': 1, 'clinical_doctor': doctors, 'completed_qty': qty,
            'completed_gross_vnd': gross, 'completed_net_vnd': None}}


class DoctorBreakdownTests(unittest.TestCase):
    def test_split_and_merge_names_without_double_counting_source_rows(self):
        first = entry(0, 'Nghĩa:2', 2, 7400000)
        rows = [first, entry(1, 'Nghĩa:1; Trang:1; Thanh:2', 4, 6000000),
                entry(2, 'BS. Thanh:2', 2, 1840000), entry(3, 'Thanh:1', 1, 1200000),
                dict(index=4, row=dict(first['row']))]
        result = doctor_breakdown(rows)
        doctors = {item['name']: item for item in result['doctors']}
        self.assertEqual(set(doctors), {'Nghĩa', 'Trang', 'Thanh'})
        self.assertEqual(doctors['Nghĩa']['gross'], 8900000)
        self.assertEqual(doctors['Trang']['gross'], 1500000)
        self.assertEqual(doctors['Thanh']['gross'], 6040000)
        self.assertEqual(doctors['Thanh']['qty'], 5)
        self.assertEqual(len(result['details']['Nghĩa']), 2)
        self.assertEqual(result['duplicateCount'], 1)
        self.assertEqual(result['unassigned']['records'], 0)

    def test_duplicate_name_tokens_and_missing_counts_are_not_invented(self):
        result = doctor_breakdown([entry(0, 'Trang:1; BS Trang:1', 2, 200),
                                   entry(1, 'Nghĩa; Thanh', 2, 300),
                                   entry(2, 'Thanh:3', 2, 400)])
        self.assertEqual(result['doctors'][0]['name'], 'Trang')
        self.assertEqual(result['doctors'][0]['gross'], 100)
        self.assertEqual(result['unassigned']['gross'], 800)
        self.assertEqual(result['unassigned']['qty'], 5)

    def test_money_is_conserved_and_original_rows_are_preserved(self):
        source = entry(0, 'Trang:1, Nghĩa:1, Thanh:1', 3, 101)
        result = doctor_breakdown([source])
        self.assertEqual(sum(item['gross'] for item in result['doctors']), 101)
        self.assertEqual(source['row']['clinical_doctor'], 'Trang:1, Nghĩa:1, Thanh:1')
        self.assertTrue(all(item['net'] is None for items in result['details'].values() for item in items))


if __name__ == '__main__':
    unittest.main()
