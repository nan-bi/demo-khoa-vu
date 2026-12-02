"""Spreadsheet and CSV grid readers plus safe pure-arithmetic formula evaluation."""
import ast
import csv
import io
import math
import re
import zipfile

from data_rules import number

FILE_LIMIT = 100 * 1024 * 1024
TOTAL_LIMIT = 500 * 1024 * 1024
ROW_LIMIT = 100000


def value_present(value):
    return value is not None and value != ''


def csv_grid(raw):
    csv.field_size_limit(FILE_LIMIT)
    # Try UTF-8 first and retain leading zero identifiers. Numeric business
    # fields may be strings; the exact-money parser handles them without floats.
    try:
        text = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        text = raw.decode('cp1258')
    sample = text[:65536]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=',;\t|')
    except csv.Error:
        dialect = csv.excel
    for row in csv.reader(io.StringIO(text), dialect):
        yield [None if item == '' else item for item in row]


def _col_letters_to_idx(letters):
    idx = 0
    for ch in letters.upper():
        idx = idx * 26 + (ord(ch) - 64)
    return idx - 1


def _safe_arith_eval(expr):
    if not expr or len(expr) > 400:
        return None
    try:
        tree = ast.parse(expr, mode='eval')
    except SyntaxError:
        return None

    def _eval(node):
        if isinstance(node, ast.Expression):
            return _eval(node.body)
        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
            return float(node.value)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            v = _eval(node.operand)
            return +v if isinstance(node.op, ast.UAdd) else -v
        if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Sub, ast.Mult, ast.Div)):
            left, right = _eval(node.left), _eval(node.right)
            if isinstance(node.op, ast.Add):
                return left + right
            if isinstance(node.op, ast.Sub):
                return left - right
            if isinstance(node.op, ast.Mult):
                return left * right
            return 0.0 if right == 0 else left / right
        raise ValueError('Unsupported formula node')

    try:
        out = _eval(tree)
        return out if math.isfinite(out) else None
    except Exception:
        return None


def _resolve_formula_grid(val_grid, formula_grid):
    rows_n = len(val_grid)
    memo = {}

    def cell_num(r, c, depth=0):
        if depth > 8 or r < 0 or r >= rows_n or c < 0:
            return 0.0
        v = val_grid[r][c] if c < len(val_grid[r]) else None
        if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v):
            return float(v)
        f = formula_grid[r][c] if r < len(formula_grid) and c < len(formula_grid[r]) else None
        if isinstance(f, str) and f.startswith('='):
            key = (r, c)
            if key in memo:
                return memo[key]
            memo[key] = 0.0
            resolved = eval_formula(f, depth + 1)
            num_res = float(resolved) if resolved is not None and math.isfinite(resolved) else 0.0
            memo[key] = num_res
            return num_res
        n = number(v)
        return float(n) if n is not None and math.isfinite(n) else 0.0

    def eval_formula(formula_str, depth=0):
        if depth > 8:
            return None
        expr = formula_str[1:].strip()
        if not expr:
            return None

        def repl_sum(m):
            inner = m.group(1)
            total = 0.0
            for part in inner.split(','):
                part = part.strip().replace('$', '')
                rm = re.fullmatch(r'([A-Za-z]{1,3})(\d+):([A-Za-z]{1,3})(\d+)', part)
                if rm:
                    c1, r1 = _col_letters_to_idx(rm.group(1)), int(rm.group(2)) - 1
                    c2, r2 = _col_letters_to_idx(rm.group(3)), int(rm.group(4)) - 1
                    for rr in range(min(r1, r2), max(r1, r2) + 1):
                        for cc in range(min(c1, c2), max(c1, c2) + 1):
                            total += cell_num(rr, cc, depth + 1)
                else:
                    cm = re.fullmatch(r'([A-Za-z]{1,3})(\d+)', part)
                    if cm:
                        total += cell_num(int(cm.group(2)) - 1, _col_letters_to_idx(cm.group(1)), depth + 1)
                    else:
                        n = _safe_arith_eval(part)
                        if n is not None:
                            total += n
            return str(total)

        expr2 = re.sub(r'(?i)\bSUM\s*\(([^()]*)\)', repl_sum, expr)
        if re.search(r'[A-Za-z_]+\s*\(', expr2):
            return None

        def repl_ref(m):
            col_s, row_s = m.group(1), m.group(2)
            return str(cell_num(int(row_s) - 1, _col_letters_to_idx(col_s), depth + 1))

        expr3 = re.sub(r'\$?([A-Za-z]{1,3})\$?(\d+)', repl_ref, expr2)
        res = _safe_arith_eval(expr3)
        if res is None:
            return None
        return int(round(res)) if abs(res - round(res)) < 1e-6 else res

    out_grid = []
    for r in range(rows_n):
        v_row = list(val_grid[r])
        f_row = formula_grid[r] if r < len(formula_grid) else []
        for c in range(len(v_row)):
            if v_row[c] is None and c < len(f_row) and isinstance(f_row[c], str) and f_row[c].startswith('='):
                evaluated = eval_formula(f_row[c], 0)
                if evaluated is not None:
                    v_row[c] = evaluated
        out_grid.append(v_row)
    return out_grid


def xlsx_sheets(raw):
    # Read-only/data-only never runs Excel macros. If formula cells lack cached
    # values (e.g. saved by LibreOffice/scripts), resolve pure math safely in RAM.
    from openpyxl import load_workbook
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        if sum(item.file_size for item in archive.infolist()) > 1024 * 1024 * 1024:
            raise ValueError('Workbook giải nén vượt giới hạn 1 GB.')
    book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True, keep_links=False)
    book_f = None
    try:
        for sheet in book.worksheets:
            if sheet.max_row and sheet.max_row > ROW_LIMIT + 31 or sheet.max_column and sheet.max_column > 301:
                yield sheet.title, None, 'Phạm vi sheet quá lớn; cần thu gọn vùng dữ liệu.', 0
                continue
            val_rows = [[cell.value for cell in row] for row in sheet.iter_rows()]
            if len(val_rows) <= 2000:
                if book_f is None:
                    book_f = load_workbook(io.BytesIO(raw), read_only=True, data_only=False, keep_links=False)
                ws_f = book_f[sheet.title]
                has_uncached_formula = False
                f_rows = []
                for r_i, row in enumerate(ws_f.iter_rows()):
                    fr = [cell.value for cell in row]
                    f_rows.append(fr)
                    if not has_uncached_formula and r_i < len(val_rows):
                        for c_i, fv in enumerate(fr):
                            if isinstance(fv, str) and fv.startswith('=') and (c_i >= len(val_rows[r_i]) or val_rows[r_i][c_i] is None):
                                has_uncached_formula = True
                                break
                if has_uncached_formula:
                    val_rows = _resolve_formula_grid(val_rows, f_rows)
            yield sheet.title, iter(val_rows), None, 1462 if book.epoch.year == 1904 else 0
    finally:
        if book_f is not None:
            book_f.close()
        book.close()


def xls_sheets(raw):
    import xlrd
    book = xlrd.open_workbook(file_contents=raw, on_demand=True)
    try:
        for sheet in book.sheets():
            if sheet.nrows > ROW_LIMIT + 31 or sheet.ncols > 301:
                yield sheet.name, None, 'Phạm vi sheet quá lớn; cần thu gọn vùng dữ liệu.', 0
            else:
                def cells(ws=sheet):
                    for i in range(ws.nrows):
                        yield [xlrd.xldate_as_datetime(cell.value, book.datemode)
                               if cell.ctype == xlrd.XL_CELL_DATE else
                               None if cell.value == '' else cell.value
                               for cell in ws.row(i)]
                yield sheet.name, cells(), None, 1462 if book.datemode else 0
    finally:
        book.release_resources()
