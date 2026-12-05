import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'backend' / 'python'))
from briefing_inputs import extract_briefing_inputs, resolve_briefing_inputs
from dashboard_view import overview_bundle, build_perf_summaries


class BriefingInputTests(unittest.TestCase):
    def table(self, rows):
        return dict(file='SYN-2026.xlsx', sheet='23.11-28.11.2026', columns=['Chỉ số', 'Số lượng'], rows=rows, sourceRows=list(range(2, len(rows) + 2)))

    def resolve(self, tables, rows=None, start='2026-11-23', end='2026-11-29'):
        return resolve_briefing_inputs([dict(hash='SYN', referenceTables=tables)], dict(fileKey='SYN', sheets=['23.11-28.11.2026']), start, end, rows)

    def test_explicit_file_values_keep_zero_and_do_not_leak_across_periods(self):
        table = self.table([{'Chỉ số': 'BI-RADS 4', 'Số lượng': 14}, {'Chỉ số': 'BI-RADS 5', 'Số lượng': 0}])
        values = self.resolve([table])['values']
        self.assertEqual(values['br4Count']['value'], 14)
        self.assertEqual(values['br5Count']['value'], 0)
        self.assertEqual(values['br4Count']['row'], 2)
        self.assertEqual(self.resolve([table], start='2026-11-16', end='2026-11-22')['values'], {})

    def test_ambiguous_file_values_are_not_silently_selected(self):
        table = self.table([{'Chỉ số': 'BI-RADS 4', 'Số lượng': 14}, {'Chỉ số': 'BI-RADS 4', 'Số lượng': 15}])
        out = self.resolve([table])
        self.assertNotIn('br4Count', out['values'])
        self.assertEqual(out['conflicts'][0]['key'], 'br4Count')

    def test_patient_counts_require_complete_identity_and_explicit_values(self):
        base = dict(status='HOANTHANH', in_snapshot=1, service_code='FA.05.0055', service_name='X-quang vú', completed_at='2026-11-24', patient_id='SYN-P1', visit_id='SYN-V1', patient_age=41)
        out = self.resolve([], [base, dict(base)])
        self.assertEqual(out['values']['over40Count']['value'], 1)
        self.assertNotIn('over40Count', self.resolve([], [dict(base, patient_age=None)])['values'])
        self.assertNotIn('over40Count', self.resolve([], [dict(base, patient_id='SUMMARY-SYN')])['values'])
        ultrasound = dict(base, service_code='FA.04.0027', service_name='Siêu âm vú', birads=4)
        values = self.resolve([], [ultrasound, dict(ultrasound)])['values']
        self.assertEqual(values['br4Count']['value'], 1)
        self.assertEqual(values['br5Count']['value'], 0)

    def test_nested_weekly_doctor_table_preserves_each_doctor_and_counts(self):
        table = dict(file='SYN-2026.xlsx', sheet='23.11-28.11.2026', columns=['A', 'B', 'C', 'D'], rows=[{'A': 'Bác sĩ', 'B': 'Ngày làm việc', 'C': 'Lượt khám', 'D': 'Tái khám'}, {'A': 'SYN A', 'B': 5, 'C': 12, 'D': 2}, {'A': 'SYN B', 'B': 4, 'C': 10, 'D': 0}])
        entries = extract_briefing_inputs(table)
        self.assertEqual([(e['doctor'], e['value']) for e in entries if e['key'] == 'visits'], [('SYN A', 12), ('SYN B', 10)])
        self.assertEqual(self.resolve([table])['values']['revisits']['SYN B']['value'], 0)

    def test_embedded_vertical_metrics_preserve_the_source_threshold_meaning(self):
        table = dict(file='SYN-2026.xlsx', sheet='23.11-28.11.2026', columns=['Số lượng', 'A', 'B', 'C', 'D'], rows=[{'Số lượng': 14, 'A': 'Bệnh lý', 'B': 'Br4', 'C': 'Br ≥5', 'D': 'XQ ≥ 40t'}, {'A': 52, 'B': 14, 'C': 0, 'D': 23}, {'A': 0.5, 'B': 0.1, 'C': 0, 'D': 0.3}])
        values = self.resolve([table])['values']
        self.assertEqual(values['benignCount']['value'], 52)
        self.assertEqual(values['br4Count']['value'], 14)
        self.assertEqual(values['br5PlusCount']['value'], 0)
        self.assertEqual(values['atLeast40Count']['value'], 23)
        self.assertNotIn('over40Count', values)
        self.assertNotIn('br5Count', values)
        self.assertEqual(self.resolve([table])['conflicts'], [])

    def test_compact_doctor_visit_layout_uses_its_own_quantity_columns(self):
        table = dict(file='SYN-2026.xlsx', sheet='23.11-28.11.2026', columns=['A', 'B', 'C', 'D', 'E'], rows=[{'A': 'Số lượt khám bs ls', 'D': 'Tái khám', 'E': 'Số ngày'}, {'A': 'SYN A', 'C': 12, 'D': 2, 'E': 5.5}, {'A': 'SYN B', 'C': 8, 'D': 0, 'E': 4}])
        values = self.resolve([table])['values']
        self.assertEqual(values['visits']['SYN A']['value'], 12)
        self.assertEqual(values['revisits']['SYN A']['value'], 2)
        self.assertEqual(values['workDays']['SYN A']['value'], 5.5)

    def test_overview_exposes_inputs_at_the_response_root(self):
        self.assertIn('ALL', build_perf_summaries([]))
        out = overview_bundle(dict(rows=[], catalog=[], config={}, **{'from': '2026-11-23', 'toExclusive': '2026-11-29'}))
        self.assertEqual(out['briefingInputs'], {'values': {}, 'conflicts': []})


if __name__ == '__main__':
    unittest.main()
