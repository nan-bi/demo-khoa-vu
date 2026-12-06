"""Approved-snapshot meeting slides and PowerPoint rendering in Python."""
import io
import math
from copy import deepcopy

from classification import BILLING_NAMES, finance_routes
from reporting import PENDING_RULES, safe_file_slug


def fmt(value):
    # Intl.NumberFormat('vi-VN') equivalent for the existing report quantities:
    # three fractional places, half up, period thousands/comma decimals.
    from decimal import Decimal, ROUND_HALF_UP
    n = Decimal(str(0 if value is None else value)).quantize(Decimal('.001'), rounding=ROUND_HALF_UP)
    sign = '-' if n < 0 else ''
    whole, _, fraction = format(abs(n), 'f').partition('.')
    grouped = f'{int(whole):,}'.replace(',', '.')
    fraction = fraction.rstrip('0')
    return sign + grouped + (',' + fraction if fraction else '')


def meeting_slides(report):
    if not isinstance(report, dict) or report.get('status') != 'approved':
        raise ValueError('Cần báo cáo đã duyệt trước khi xuất PowerPoint.')
    stats = report['stats']
    scope = stats['scopeLabel'] + '. ' if stats.get('scopeLabel') else 'Snapshot cũ: giữ nguyên phạm vi khi chốt. '
    slides = [dict(title='Báo cáo giao ban Khoa Một', headers=['Chỉ tiêu', 'Giá trị', 'Đơn vị'],
                   rows=[['Sản lượng hoàn thành', fmt(stats['qty']), 'đơn vị dịch vụ'],
                         ['Giá trị nguồn trước giảm', fmt(stats['gross']), 'VND'],
                         ['Sau giảm / phân bổ đã biết', fmt(stats['net']), 'VND'],
                         ['Dòng thiếu sau giảm', stats['missing'], 'dòng']],
                   note=scope + 'Các giá trị là các góc nhìn riêng, không cộng chồng. Chưa phải tiền thực thu.')]
    services = [r for r in stats['table'] if r['qty']]
    for i in range(0, len(services), 7):
        slides.append(dict(title=f'Chi tiết dịch vụ · {i // 7 + 1}', headers=['Dịch vụ', 'SL hoàn thành', 'Trước giảm VND', 'Sau giảm đã biết VND'],
                           rows=[[r['name'], fmt(r['qty']), fmt(r['gross']), fmt(r['net'])] for r in services[i:i + 7]],
                           note='Đơn vị dịch vụ không đồng nhất số lượt hay số người. Dòng thiếu sau giảm được ghi ở phần đối soát.'))
    revenue = report.get('serviceRevenue')
    if revenue:
        for i in range(0, len(revenue['lines']), 7):
            slides.append(dict(title=f'Doanh thu theo đơn giá × số lượng · {i // 7 + 1}', headers=['Dịch vụ / nhóm giá', 'Đơn giá VND', 'SL', 'Doanh thu VND'],
                               rows=[[r['name'] + ' / ' + BILLING_NAMES[r['type']], 'Chờ đối soát' if r['price'] is None else fmt(r['price']), fmt(r['qty']), 'Chưa tính' if r['revenue'] is None else fmt(r['revenue'])] for r in revenue['lines'][i:i + 7]],
                               note=f"Phần tính được: {fmt(revenue['knownRevenue'])} VND; {revenue['missingRecords']} dòng chưa đủ giá/phân loại. Giá và cấu hình giữ tại thời điểm chốt."))
    all_revenue=report.get('allRevenue')
    if all_revenue:
        for key,title in [('byOrdering','Doanh thu tất cả khoa · khoa chỉ định'),('byPerforming','Doanh thu tất cả khoa · khoa thực hiện'),('byBilling','Doanh thu tất cả khoa · nhóm giá')]:
            for i in range(0,len(all_revenue[key]),7):
                slides.append(dict(title=title,headers=['Khoa / nhóm','Số lượng','Doanh thu đủ giá VND','Dòng thiếu giá'],rows=[[r['label'],fmt(r['qty']),fmt(r['knownRevenue']),r['missingRecords']] for r in all_revenue[key][i:i+7]],note=f"Tổng toàn bộ khoa: {fmt(all_revenue['revenue']['knownRevenue'])} VND; {all_revenue['pendingRecords']} dòng chưa rõ khoa chưa cộng. Hai góc nhìn khoa không cộng với nhau. Snapshot cố định."))
        for i in range(0,len(all_revenue['revenue']['lines']),7):
            slides.append(dict(title='Doanh thu tất cả khoa · từng dịch vụ',headers=['Dịch vụ / nhóm giá','Đơn giá VND','Số lượng','Doanh thu VND'],rows=[[r['name']+' / '+BILLING_NAMES[r['type']],'Chờ đối soát' if r['price'] is None else fmt(r['price']),fmt(r['qty']),'Chưa tính' if r['revenue'] is None else fmt(r['revenue'])] for r in all_revenue['revenue']['lines'][i:i+7]],note='Mọi khoa trong nguồn hợp lệ tại thời điểm chốt; thiếu giá giữ chưa xác định.'))
    routes = finance_routes(stats['completed'], (revenue or {}).get('configuration'))
    slides.append(dict(title='Phân loại tài chính theo khoa', headers=['Phần dữ liệu', 'SL hoàn thành', 'Trước giảm VND'], rows=[[r['label'], fmt(r['qty']), fmt(r['gross'])] for r in routes], note='Các phần tách biệt. Không tự gán khoa từ tên dịch vụ.'))
    slides.append(dict(title='Đối soát và nhận xét', headers=['Nội dung', 'Chi tiết'], rows=[['Nguồn bị loại trước chốt', f"{report.get('excludedCount') or 0} dòng toàn nguồn"], ['Thiếu sau giảm', f"{stats['missing']} dòng trong kỳ"], ['Đến muộn không cộng', f"{stats['late']} dòng"]], note=report.get('narrative') or 'Chưa có nhận xét.'))
    for i in range(0, len(PENDING_RULES), 3):
        slides.append(dict(title=f'Nghiệp vụ chờ khoa xác nhận · {i // 3 + 1}', headers=['Nội dung', 'Giới hạn'], rows=deepcopy(PENDING_RULES[i:i + 3]), note='Báo cáo nội bộ theo nguồn và quy tắc tại thời điểm chốt; các mục chờ xác nhận được liệt kê trong bảng.'))
    return slides


def presentation(report):
    from pptx import Presentation
    from pptx.util import Inches, Pt
    from pptx.dml.color import RGBColor
    from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
    deck = Presentation()
    deck.slide_width, deck.slide_height = Inches(13.333333), Inches(7.5)
    deck.core_properties.author = 'Khoa Một · Dashboard nội bộ'
    deck.core_properties.title = 'Báo cáo giao ban'
    deck.core_properties.subject = report['id']
    pink, ink, muted = 'EBC6D5', '74445B', '6B5962'
    white = 'FFFFFF'
    def textbox(slide, value, x, y, width, height, size=12, bold=False, color=ink):
        shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(width), Inches(height))
        frame = shape.text_frame
        frame.word_wrap = True
        frame.margin_left = frame.margin_right = Inches(.02)
        paragraph = frame.paragraphs[0]
        paragraph.text = str(value)
        for run in paragraph.runs:
            run.font.name = 'Arial'
            run.font.size = Pt(size)
            run.font.bold = bold
            run.font.color.rgb = RGBColor.from_string(color)
        return shape
    def capacity(data):
        # Wrap long clinical service names and notes rather than silently
        # clipping rows. Split additional pages with headers repeated.
        max_chars = 52 if len(data['headers']) <= 2 else 36
        pages, page, height = [], [], 0
        for row in data['rows']:
            lines = max(max(1, math.ceil(len(str(v if v is not None else 'Chưa có')) / max_chars)) for v in row)
            row_height = max(.4, .22 * lines + .12)
            if page and height + row_height > 3.85:
                pages.append(page)
                page, height = [], 0
            page.append((row, min(row_height, 3.85)))
            height += row_height
        if page or not pages:
            pages.append(page)
        return pages
    page_number = 0
    for data in meeting_slides(report):
        for part, rows in enumerate(capacity(data)):
            page_number += 1
            slide = deck.slides.add_slide(deck.slide_layouts[6])
            slide.background.fill.solid()
            slide.background.fill.fore_color.rgb = RGBColor.from_string('FFFAFC')
            title = data['title'] + (f' · tiếp {part + 1}' if part else '')
            textbox(slide, title, .6, .35, 12.1, .6, 24, True)
            textbox(slide, f"{report['week']} → trước {report['end']} · {report['id']} · v{report['version']}", .6, 1.02, 12.1, .45, 11, color=muted)
            count = len(data['headers'])
            table = slide.shapes.add_table(len(rows) + 1, count, Inches(.6), Inches(1.65), Inches(12.1), Inches(.45 + sum(h for _, h in rows))).table
            # Give narrative/service columns room while keeping quantities
            # aligned. All editable table cells are retained in the PPTX.
            if count == 2:
                table.columns[0].width, table.columns[1].width = Inches(3.2), Inches(8.9)
            elif count >= 3:
                table.columns[0].width = Inches(5.2)
                for i in range(1, count):
                    table.columns[i].width = Inches(6.9 / (count - 1))
            table.rows[0].height = Inches(.45)
            contents = [data['headers']] + [row for row, _ in rows]
            for ri, row in enumerate(contents):
                if ri:
                    table.rows[ri].height = Inches(rows[ri - 1][1])
                for ci, value in enumerate(row):
                    cell = table.cell(ri, ci)
                    cell.text = str(value if value is not None else 'Chưa có')
                    cell.margin_left = cell.margin_right = Inches(.08)
                    cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                    cell.fill.solid()
                    cell.fill.fore_color.rgb = RGBColor.from_string(pink if ri == 0 else white)
                    for paragraph in cell.text_frame.paragraphs:
                        paragraph.alignment = PP_ALIGN.LEFT
                        for run in paragraph.runs:
                            run.font.name = 'Arial'
                            run.font.size = Pt(12 if ri == 0 else 11)
                            run.font.bold = ri == 0
                            run.font.color.rgb = RGBColor.from_string(ink)
            textbox(slide, data['note'], .6, 6.03, 12.1, .86, 10, color=muted)
            textbox(slide, f'Khoa Một · Báo cáo nội bộ · {page_number}', .6, 7.06, 12.1, .25, 9, color=muted)
            slide.notes_slide.notes_text_frame.text = f"Snapshot {report['id']}; chốt {report['createdAt']}. Cùng số liệu với Excel báo cáo.\n{data['note']}"
    output = io.BytesIO()
    deck.save(output)
    return output.getvalue()


def _set_cell_border(cell, color_hex='E5D4DC', width_emu='12700'):
    from pptx.oxml.xmlchemy import OxmlElement
    tc_pr = cell._tc.get_or_add_tcPr()
    for tag in ('a:lnL', 'a:lnR', 'a:lnT', 'a:lnB'):
        existing = tc_pr.find(f'{{{tc_pr.nsmap["a"]}}}{tag[2:]}')
        if existing is not None:
            tc_pr.remove(existing)
        ln = OxmlElement(tag)
        ln.set('w', width_emu)
        ln.set('cap', 'flat')
        ln.set('cmpd', 'sng')
        solid = OxmlElement('a:solidFill')
        clr = OxmlElement('a:srgbClr')
        clr.set('val', color_hex)
        solid.append(clr)
        ln.append(solid)
        tc_pr.append(ln)


def giao_ban_presentation(payload):
    from pptx import Presentation
    from pptx.util import Inches, Pt
    from pptx.dml.color import RGBColor
    from pptx.enum.shapes import MSO_SHAPE
    from pptx.enum.text import MSO_ANCHOR, PP_ALIGN

    computed = payload.get('computed') or {}
    ops = payload.get('ops') or {}
    active_year = str(payload.get('activeYear') or '2026')
    range_label = str(payload.get('rangeLabel') or '')
    period_agg = payload.get('periodAgg') or {}

    WINE, GOLD, BG, TEXT, MUTED, SUB, BORDER, WHITE = (
        '74445B', 'B39960', 'FAF6F8', '2A1E24', '6B5962', 'F5E6EC', 'E5D4DC', 'FFFFFF'
    )
    deck = Presentation()
    deck.slide_width, deck.slide_height = Inches(13.333333), Inches(7.5)
    deck.core_properties.author = 'Khoa Một'
    deck.core_properties.title = f'Giao ban Khoa Một · {range_label}'

    def add_text(slide, value, x, y, w, h, *, size=14, bold=False, italic=False, color=TEXT, align=PP_ALIGN.LEFT):
        box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = Inches(0.04)
        for idx, line in enumerate(str(value or '').split('\n')):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.text = line
            p.alignment = align
            for run in p.runs:
                run.font.name = 'Arial'
                run.font.size = Pt(size)
                run.font.bold = bold
                run.font.italic = italic
                run.font.color.rgb = RGBColor.from_string(color)
        return box

    def new_slide(bg_hex=BG):
        s = deck.slides.add_slide(deck.slide_layouts[6])
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = RGBColor.from_string(bg_hex)
        return s

    def add_header(slide, num, title, subtitle=''):
        banner = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333333), Inches(0.85))
        banner.fill.solid()
        banner.fill.fore_color.rgb = RGBColor.from_string(WINE)
        banner.line.fill.background()
        add_text(slide, f'{num}. {title}', 0.4, 0.15, 10.1, 0.55, size=20, bold=True, color=WHITE)
        add_text(slide, f'Khoa Một · {range_label}', 10.5, 0.22, 2.5, 0.4, size=11, color=SUB, align=PP_ALIGN.RIGHT)
        if subtitle:
            add_text(slide, subtitle, 0.4, 0.95, 12.5, 0.35, size=11, italic=True, color=MUTED)

    def add_table(slide, headers, rows, *, x=0.5, y=1.4, w=12.3, row_h=0.56, font_size=12, widths=None):
        total_rows = 1 + len(rows)
        col_count = len(headers)
        tbl_shape = slide.shapes.add_table(total_rows, col_count, Inches(x), Inches(y), Inches(w), Inches(row_h * total_rows))
        tbl = tbl_shape.table
        col_widths = widths or [w / col_count] * col_count
        for ci, cw in enumerate(col_widths):
            tbl.columns[ci].width = Inches(cw)
        all_rows = [headers] + rows
        for ri, row in enumerate(all_rows):
            tbl.rows[ri].height = Inches(row_h)
            for ci, val in enumerate(row):
                cell = tbl.cell(ri, ci)
                cell.text = '' if val is None else str(val)
                cell.margin_left = cell.margin_right = Inches(0.08)
                cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                cell.fill.solid()
                cell.fill.fore_color.rgb = RGBColor.from_string(WINE if ri == 0 else WHITE)
                _set_cell_border(cell, BORDER)
                for p in cell.text_frame.paragraphs:
                    p.alignment = PP_ALIGN.LEFT
                    for run in p.runs:
                        run.font.name = 'Arial'
                        run.font.size = Pt(font_size)
                        run.font.bold = ri == 0
                        run.font.color.rgb = RGBColor.from_string(WHITE if ri == 0 else TEXT)

    def add_card(slide, text_val, *, font_size=18):
        card = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.6), Inches(1.6), Inches(12.1), Inches(4.5))
        card.fill.solid()
        card.fill.fore_color.rgb = RGBColor.from_string(WHITE)
        card.line.color.rgb = RGBColor.from_string(BORDER)
        tf = card.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0.25)
        tf.vertical_anchor = MSO_ANCHOR.TOP
        for idx, line in enumerate(str(text_val or '–').split('\n')):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.text = line
            for run in p.runs:
                run.font.name = 'Arial'
                run.font.size = Pt(font_size)
                run.font.color.rgb = RGBColor.from_string(TEXT)

    s1 = new_slide(WINE)
    add_text(s1, 'BÁO CÁO GIAO BAN 2026', 0.8, 1.8, 11.7, 0.8, size=36, bold=True, color=WHITE)
    add_text(s1, 'KHOA MỘT', 0.8, 2.7, 11.7, 0.7, size=28, bold=True, color=GOLD)
    add_text(s1, f'Kỳ báo cáo: {range_label}', 0.8, 3.6, 11.7, 0.5, size=18, color=SUB)

    target = computed.get('target', 0)
    total_gross = computed.get('totalGross', 0)
    diff = total_gross - target
    s2 = new_slide()
    add_header(s2, 2, 'DOANH THU & CHỈ TIÊU TUẦN', 'Doanh thu đã xác nhận và tính toán theo công thức chuẩn Excel')
    add_table(s2, ['Chỉ tiêu / Hạng mục doanh thu', 'Giá trị (VND)', 'Tỷ lệ / Thuyết minh'], [
        [f'Chỉ tiêu tuần (Năm {active_year})', fmt(target), f"{computed.get('pctTarget', 0)}% so với Chỉ tiêu ({computed.get('pctTargetExact', '0.0')}%)"],
        [f'TB tuần 6 tháng đầu năm ({active_year})', fmt(computed.get('baseline', 0)), f"{computed.get('pctBaseline', 0)}% so với TB tuần 6T đầu năm ({computed.get('pctBaselineExact', '0.0')}%)"],
        ['TỔNG DOANH THU THỰC ĐẠT', fmt(total_gross), f"Chênh lệch chỉ tiêu: {'+' if diff >= 0 else ''}{fmt(diff)} VND"],
        ['1. Ngoại trú Khu vực Một & UpSale KSKTQ', fmt(computed.get('outpatientGross', 0)), 'Bảng dịch vụ chính + Khác + Chỉ định khác + UpSale'],
        ['2. Gói KSKTQ (Khu vực Một & Hai)', fmt(computed.get('ksktqGross', 0)), 'Siêu âm + X-Quang 2D/3D KSKTQ'],
        ['3. Điều trị Nội trú Khoa Một', fmt(computed.get('inpatientGross', 0)), 'Tổng doanh thu nội trú sau trừ Dược & VTTH'],
        ['4. Chuyên khoa khác (CK khác)', fmt(computed.get('otherDeptGross', 0)), 'X-Quang 2D/3D, Siêu âm, MRI chuyên khoa khác'],
    ], x=0.5, y=1.4, w=12.3, row_h=0.56, font_size=13, widths=[4.5, 2.8, 5.0])

    s3 = new_slide()
    add_header(s3, 3, 'CƠ CẤU DOANH THU THEO DỊCH VỤ TRONG KỲ')
    top_services = sorted([r for r in (period_agg.get('table') or []) if (r.get('qty') or 0) > 0], key=lambda r: r.get('gross') or 0, reverse=True)[:10]
    add_table(s3, ['Mã DV', 'Tên dịch vụ', 'Nhóm', 'SL', 'Doanh thu (VND)'],
              [[r.get('code', ''), r.get('name', ''), r.get('group') or '', fmt(r.get('qty', 0)), fmt(r.get('gross', 0))] for r in top_services],
              x=0.5, y=1.3, w=12.3, row_h=0.48, font_size=11, widths=[1.8, 5.2, 2.2, 1.1, 2.0])

    us_total = computed.get('usTotal', 0)
    benign = ops.get('benignCount', 0)
    consult = ops.get('specialtyConsultCount', 0)
    s4 = new_slide()
    add_header(s4, 4, 'TÌNH HÌNH CHUNG: SIÊU ÂM & X-QUANG')
    add_table(s4, ['Chỉ tiêu', 'Số lượng / Chi tiết'], [
        ['SỐ LƯỢT X-QUANG', f"{fmt(computed.get('xqTotal', 0))} lượt"],
        ['SỐ LƯỢT SIÊU ÂM', f"{fmt(us_total)} lượt"],
        ['Chi tiết Siêu âm', f"Bệnh lý: {benign} – BR4: {ops.get('br4Count', 0)} – BR5: {ops.get('br5Count', 0)} | > 40 tuổi: {ops.get('over40Count', 0)}"],
    ], x=0.5, y=1.5, w=12.3, row_h=0.8, font_size=15, widths=[4.2, 8.1])

    benign_pct = f'{(benign / us_total) * 100:.1f}' if us_total > 0 else '0.0'
    consult_pct = f'{(consult / benign) * 100:.1f}' if benign > 0 else '0.0'
    s5 = new_slide()
    add_header(s5, 5, 'TÌNH HÌNH UPSALE CẬN LÂM SÀNG')
    add_table(s5, ['Hạng mục UpSale', 'Số lượng', 'Tỷ lệ / Ghi chú'], [
        ['Bệnh lý / Tổng Siêu âm', f'{benign} / {fmt(us_total)}', f'Tỷ lệ: {benign_pct}%'],
        ['Khám chuyên khoa', str(consult), f'Tỷ lệ: {consult_pct}%'],
        ['X-Quang UpSale', fmt(computed.get('upsaleXq', 0)), 'Theo dữ liệu trong kỳ'],
        ['SÂ vú 2 bên UpSale', fmt(computed.get('upsaleUs2b', 0)), 'Theo dữ liệu trong kỳ'],
        ['MRI (Thường + Sàng lọc)', fmt(computed.get('upsaleMri', 0)), 'Theo dữ liệu trong kỳ'],
        ['SÂ ĐHM + Vi mạch', fmt(computed.get('upsaleDhmVm', 0)), 'Theo dữ liệu trong kỳ'],
    ], x=0.5, y=1.4, w=12.3, row_h=0.65, font_size=13, widths=[4.8, 3.0, 4.5])

    s6 = new_slide()
    add_header(s6, 6, 'CHỈ ĐỊNH CHUYÊN SÂU THEO BÁC SĨ LÂM SÀNG')
    add_table(s6, ['Bác sĩ lâm sàng', 'SLUT', 'MRI', 'MRI Sàng lọc', 'SA VM', 'SA Elasto', 'CEM'],
              [[r.get('doctor', ''), fmt(r.get('slut', 0)), fmt(r.get('mri', 0)), fmt(r.get('mriScreen', 0)), fmt(r.get('savm', 0)), fmt(r.get('saelasto', 0)), fmt(r.get('cem', 0))] for r in (computed.get('clinMatrixRows') or [])],
              x=0.5, y=1.4, w=12.3, row_h=0.55, font_size=12, widths=[3.3, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5])

    s7 = new_slide()
    add_header(s7, 7, 'TỔNG LƯỢT KHÁM & TỶ LỆ TÁI KHÁM', f"Tổng lượt khám: {fmt(computed.get('totalExam', 0))} · Tái khám: {fmt(computed.get('examRevisit', 0))} ({computed.get('revisitRate', '0.0')}%)")
    add_table(s7, ['Bác sĩ lâm sàng', 'Ngày làm việc', 'Tổng lượt khám', 'Tái khám'],
              [[r.get('doctor', ''), str(r.get('days', 0)), fmt(r.get('visits', 0)), fmt(r.get('revisits', 0))] for r in (computed.get('clinVisitRows') or [])],
              x=0.5, y=1.5, w=12.3, row_h=0.6, font_size=13, widths=[4.3, 2.5, 2.8, 2.7])

    s9 = new_slide()
    add_header(s9, 9, 'CẬN LÂM SÀNG THEO NGUỒN (KHU VỰC MỘT · CK KHÁC · SKTQ)')
    cls_cols = ['sa2d1b', 'sa2d2b', 'sa3d', 'sadhm', 'savm', 'xq2d1b', 'xq2d2b', 'xq3d1b', 'xq3d2b', 'cem', 'mri', 'total']
    add_table(s9, ['Nguồn', 'SÂ 2D 1B', 'SÂ 2D 2B', 'SÂ 3D', 'SÂ ĐHM', 'SÂ VM', 'XQ 2D 1B', 'XQ 2D 2B', 'XQ 3D 1B', 'XQ 3D 2B', 'CEM', 'MRI', 'Tổng'],
              [[r.get('source', '')] + [fmt(r.get(k, 0)) for k in cls_cols] for r in (computed.get('clsSourceRows') or [])],
              x=0.4, y=1.5, w=12.5, row_h=0.7, font_size=10, widths=[1.46] + [0.92] * 12)

    s10 = new_slide()
    procs = computed.get('procedures') or {}
    proc_keys = list(procs.keys()) or ['Thủ thuật']
    proc_vals = [fmt(procs[k]) for k in procs] if procs else ['0']
    add_header(s10, 10, 'PHẪU THUẬT & THỦ THUẬT CAN THIỆP', f"Tổng chỉ định can thiệp: {fmt(computed.get('totalProcedures', 0))}")
    add_table(s10, proc_keys, [proc_vals], x=0.4, y=1.8, w=12.5, row_h=0.8, font_size=11)

    s11 = new_slide()
    add_header(s11, 11, 'CÔNG VIỆC BÁC SĨ CHẨN ĐOÁN HÌNH ẢNH', f"Tổng Siêu âm: {fmt(us_total)} · X-Quang: {fmt(computed.get('xqTotal', 0))} · MRI: {fmt(computed.get('mriTotal', 0))} · Can thiệp: {fmt(computed.get('intervTotal', 0))}")
    add_table(s11, ['Bác sĩ CĐHA', 'Siêu Âm', 'X-Quang', 'MRI', 'Can Thiệp (Chỉ định)'],
              [[r.get('doctor', ''), fmt(r.get('us', 0)), fmt(r.get('xq', 0)), fmt(r.get('mri', 0)), fmt(r.get('interv', 0))] for r in (computed.get('cdhaRows') or [])],
              x=0.5, y=1.4, w=12.3, row_h=0.45, font_size=11, widths=[3.5, 2.2, 2.2, 2.2, 2.2])

    s12 = new_slide()
    add_header(s12, 12, 'TRỰC NỘI TRÚ')
    add_table(s12, ['Ngày trực', 'Ca trực', 'Bác sĩ', 'ĐD / KTV'],
              [[r.get('date', ''), r.get('shift', ''), r.get('doctor', ''), r.get('nurse', '')] for r in (ops.get('dutyRows') or [])],
              x=0.5, y=1.5, w=12.3, row_h=0.7, font_size=13, widths=[2.5, 2.5, 3.8, 3.5])

    for p in (ops.get('followUpPatients') or []):
        sp = new_slide()
        add_header(sp, p.get('slide', 13), 'BỆNH NHÂN THEO DÕI / PHẪU THUẬT')
        add_card(sp, f"{p.get('info', '')}\n\n{p.get('diagnosis', '')}", font_size=18)

    s17 = new_slide()
    add_header(s17, 17, 'SỰ CỐ & AN TOÀN NGƯỜI BỆNH')
    add_card(s17, ops.get('incident') or '–', font_size=18)

    s18 = new_slide()
    add_header(s18, 18, 'ĐÀO TẠO CHUYÊN MÔN')
    add_table(s18, ['Ngày', 'Tên bài báo cáo', 'Người báo cáo / Hướng dẫn', 'Tham gia'],
              [[r.get('date', ''), r.get('topic', ''), r.get('speaker', ''), r.get('attendees', '')] for r in (ops.get('trainingRows') or [])],
              x=0.5, y=1.5, w=12.3, row_h=0.7, font_size=13, widths=[2.0, 5.1, 3.0, 2.2])

    s19 = new_slide()
    add_header(s19, 19, f'LỊCH LÀM VIỆC TUẦN ({range_label})')
    add_table(s19, ['Vị trí', 'Bác sĩ', 'ĐD / KTV', 'Hành chính'],
              [[r.get('location', ''), r.get('doctor', ''), r.get('nurse', ''), r.get('admin', '')] for r in (ops.get('weeklySchedule') or [])],
              x=0.4, y=1.4, w=12.5, row_h=1.1, font_size=11, widths=[2.2, 4.5, 3.6, 2.2])

    s20 = new_slide()
    add_header(s20, 20, 'LỊCH TRỰC TRƯA')
    add_table(s20, ['Bộ phận', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'],
              [[r.get('dept', ''), r.get('t2', ''), r.get('t3', ''), r.get('t4', ''), r.get('t5', ''), r.get('t6', '')] for r in (ops.get('lunchDuty') or [])],
              x=0.5, y=1.5, w=12.3, row_h=0.75, font_size=13, widths=[2.3, 2.0, 2.0, 2.0, 2.0, 2.0])

    s21 = new_slide()
    add_header(s21, 21, 'LỊCH KHÁM SỨC KHỎE TỔNG QUÁT (SKTQ)')
    add_card(s21, ops.get('sktqSchedule') or '–', font_size=16)

    s22 = new_slide()
    add_header(s22, 22, 'VIỆC CẦN LÀM & KẾ HOẠCH TUẦN TỚI')
    add_card(s22, ops.get('todoNotes') or '–', font_size=16)

    output = io.BytesIO()
    deck.save(output)
    file_name = f"BAO_CAO_GIAO_BAN_KHOA_VU_{safe_file_slug(range_label)}.pptx"
    return dict(fileName=file_name, slideCount=len(deck.slides)), output.getvalue()
