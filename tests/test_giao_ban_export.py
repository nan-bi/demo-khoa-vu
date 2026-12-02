import base64
import io
import sys
import unittest
import zipfile
from pathlib import Path

from openpyxl import load_workbook
from pptx import Presentation

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend' / 'python'))

from data_engine import dispatch
from presentation import giao_ban_presentation
from quality_check import parse_standards_file
from reporting import giao_ban_workbook, sheets_workbook


def sample_giao_ban_payload():
    return {
        'activeYear': '2026',
        'rangeLabel': '2026-11-24 → 2026-11-30',
        'periodAgg': {
            'qty': 42,
            'gross': 825_000_000,
            'table': [
                {'code': 'FA.04.0127', 'name': 'Siêu âm tuyến vú hai bên', 'group': 'Siêu âm vú', 'qty': 25, 'gross': 500_000_000},
                {'code': 'FA.01.0013', 'name': 'Chụp cộng hưởng từ vú', 'group': 'MRI vú', 'qty': 5, 'gross': 325_000_000},
            ],
        },
        'overviewPerfSummary': {
            'vu': {'gross': 700_000_000, 'qty': 35},
            'other': {'gross': 125_000_000, 'qty': 7},
        },
        'computed': {
            'target': 768_990_641,
            'baseline': 585_951_547,
            'totalGross': 825_000_000,
            'outpatientGross': 520_000_000,
            'ksktqGross': 150_000_000,
            'inpatientGross': 95_000_000,
            'otherDeptGross': 60_000_000,
            'pctTarget': 107,
            'pctBaseline': 141,
            'pctTargetExact': '107.3',
            'pctBaselineExact': '140.8',
            'xqTotal': 18,
            'usTotal': 64,
            'mriTotal': 5,
            'intervTotal': 4,
            'totalExam': 40,
            'examRevisit': 12,
            'revisitRate': '30.0',
            'totalProcedures': 4,
            'upsaleXq': 3,
            'upsaleUs2b': 6,
            'upsaleMri': 2,
            'upsaleDhmVm': 4,
            'clinMatrixRows': [
                {'doctor': 'Tiềm', 'slut': 2, 'mri': 1, 'mriScreen': 1, 'savm': 2, 'saelasto': 1, 'cem': 0},
                {'doctor': 'Tổng', 'slut': 2, 'mri': 1, 'mriScreen': 1, 'savm': 2, 'saelasto': 1, 'cem': 0},
            ],
            'clinVisitRows': [
                {'doctor': 'Tiềm', 'days': 5, 'visits': 22, 'revisits': 8},
                {'doctor': 'Trang', 'days': 5, 'visits': 18, 'revisits': 4},
            ],
            'clsSourceRows': [
                {'source': 'PK Vú', 'sa2d1b': 4, 'sa2d2b': 30, 'sa3d': 2, 'sadhm': 2, 'savm': 2, 'xq2d1b': 1, 'xq2d2b': 10, 'xq3d1b': 0, 'xq3d2b': 2, 'cem': 0, 'mri': 4, 'other': 0, 'total': 57},
                {'source': 'SKTQ', 'sa2d1b': 0, 'sa2d2b': 24, 'sa3d': 0, 'sadhm': 0, 'savm': 0, 'xq2d1b': 0, 'xq2d2b': 5, 'xq3d1b': 0, 'xq3d2b': 0, 'cem': 0, 'mri': 1, 'other': 0, 'total': 30},
            ],
            'procedures': {'VAE': 1, 'VABB': 1, 'FNA': 1, 'CNB': 1, 'PHCN': 0},
            'cdhaRows': [
                {'doctor': 'BS Thảo', 'us': 34, 'xq': 10, 'mri': 2, 'interv': 3},
                {'doctor': 'BS Tôn', 'us': 30, 'xq': 8, 'mri': 3, 'interv': 1},
            ],
        },
        'ops': {
            'benignCount': 20,
            'br4Count': 4,
            'br5Count': 1,
            'over40Count': 12,
            'specialtyConsultCount': 8,
            'dutyRows': [{'date': '24/11/2026', 'shift': 'Ngày/đêm', 'doctor': 'BS Nghĩa', 'nurse': 'ĐD Diễm'}],
            'followUpPatients': [
                {'slide': 13, 'info': 'BN giả lập 1 | PID: SYN-1', 'diagnosis': 'Theo dõi sau VABB'},
                {'slide': 14, 'info': 'BN giả lập 2 | PID: SYN-2', 'diagnosis': 'Theo dõi sau VAE'},
                {'slide': 15, 'info': 'BN giả lập 3 | PID: SYN-3', 'diagnosis': 'Theo dõi giải phẫu bệnh'},
                {'slide': 16, 'info': 'BN giả lập 4 | PID: SYN-4', 'diagnosis': 'Ổn định'},
            ],
            'incident': 'Không ghi nhận sự cố chuyên môn trong kỳ.',
            'trainingRows': [{'date': '28/11/2026', 'topic': 'Cập nhật BI-RADS', 'speaker': 'BS Ngọc', 'attendees': 'Toàn khoa'}],
            'weeklySchedule': [{'location': 'TẦNG 3 TT VÚ', 'doctor': 'BS Tiềm', 'nurse': 'ĐD Diễm', 'admin': 'HC Nguyệt'}],
            'lunchDuty': [{'dept': 'BS CĐHA', 't2': 'Thảo', 't3': 'Tuấn', 't4': 'Tôn', 't5': 'Thúy', 't6': 'Huệ'}],
            'sktqSchedule': 'TẦNG 4 – TRUNG TÂM KSK 1',
            'todoNotes': 'Rà soát tiến độ chỉ tiêu doanh thu tuần.',
        },
    }


class GiaoBanExportTests(unittest.TestCase):
    def test_giao_ban_workbook_has_6_sheets_and_raw_numbers_no_formulas(self):
        payload = sample_giao_ban_payload()
        payload['computed']['clinVisitRows'].append({'doctor': '=CMD|calc', 'days': 1, 'visits': 2, 'revisits': 0})
        meta, raw = giao_ban_workbook(payload)
        self.assertEqual(meta['fileName'], 'BAO_CAO_GIAO_BAN_KHOA_VU_2026_11_24_2026_11_30.xlsx')
        expected_sheets = [
            '1_TONG_QUAN_DOANH_THU',
            '2_BS_LAM_SANG_CHI_DINH',
            '3_LUOT_KHAM_BS_LS',
            '4_CAN_LAM_SANG_NGUON',
            '5_PHAU_THUAT_CAN_THIEP',
            '6_CONG_VIEC_BS_CDHA',
        ]
        self.assertEqual(meta['sheetNames'], expected_sheets)
        wb = load_workbook(io.BytesIO(raw), data_only=False)
        self.assertEqual(wb.sheetnames, expected_sheets)
        self.assertEqual(wb['1_TONG_QUAN_DOANH_THU']['B6'].value, 825_000_000)
        self.assertEqual(wb['3_LUOT_KHAM_BS_LS']['A4'].value, "'=CMD|calc")
        wb.close()
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            for name in archive.namelist():
                if name.startswith('xl/worksheets/sheet') and name.endswith('.xml'):
                    self.assertNotIn('<f>', archive.read(name).decode('utf-8'))

    def test_giao_ban_presentation_builds_21_slides_covering_sections_1_to_22(self):
        payload = sample_giao_ban_payload()
        meta, raw = giao_ban_presentation(payload)
        self.assertEqual(meta['fileName'], 'BAO_CAO_GIAO_BAN_KHOA_VU_2026_11_24_2026_11_30.pptx')
        self.assertEqual(meta['slideCount'], 21)
        prs = Presentation(io.BytesIO(raw))
        self.assertEqual(len(prs.slides), 21)
        all_text = '\n'.join(
            shape.text
            for slide in prs.slides
            for shape in slide.shapes
            if shape.has_text_frame
        )
        self.assertIn('KHOA VÚ VMTC', all_text)
        self.assertIn('2. DOANH THU & CHỈ TIÊU TUẦN', all_text)
        self.assertIn('7. TỔNG LƯỢT KHÁM & TỶ LỆ TÁI KHÁM', all_text)
        self.assertIn('22. VIỆC CẦN LÀM & KẾ HOẠCH TUẦN TỚI', all_text)
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            slide_xmls = [archive.read(n).decode('utf-8') for n in archive.namelist() if n.startswith('ppt/slides/slide') and n.endswith('.xml')]
            self.assertEqual(len(slide_xmls), 21)
            joined_xml = ''.join(slide_xmls)
            self.assertIn('825.000.000', joined_xml)
            self.assertIn('<a:tbl>', joined_xml)

    def test_sheets_workbook_and_standards_parser_roundtrip(self):
        meta, raw = sheets_workbook({
            'fileName': 'MAU_DOI_CHIEU_CHUAN.xlsx',
            'sheets': [{
                'name': 'DOI_CHIEU_CHUAN',
                'rows': [
                    ['source_file', 'source_sheet', 'source_row', 'expected_route', 'expected_service_code', 'expected_revenue_vnd'],
                    ['demo.xlsx', 'CANONICAL', 2, 'VU_INTERNAL', 'FA.04.0127', 500000],
                ],
            }],
        })
        self.assertEqual(meta['sheetNames'], ['DOI_CHIEU_CHUAN'])
        parsed = parse_standards_file('MAU_DOI_CHIEU_CHUAN.xlsx', base64.b64encode(raw).decode('ascii'))
        self.assertEqual(len(parsed), 1)
        self.assertEqual(parsed[0]['expected_route'], 'VU_INTERNAL')
        self.assertEqual(parsed[0]['expected_revenue_vnd'], 500000)

        res = dispatch('template-workbook', {'mode': 'giao-ban', **sample_giao_ban_payload()})
        self.assertTrue(res['content'])
        res_ppt = dispatch('meeting-presentation', {'mode': 'giao-ban', **sample_giao_ban_payload()})
        self.assertEqual(res_ppt['slideCount'], 21)


if __name__ == '__main__':
    unittest.main()
