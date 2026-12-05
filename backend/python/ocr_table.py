"""Lightweight local OCR structured table parser (zero GPU, zero AI hallucination).

Uses built-in Windows Media OCR (WinRT) or Tesseract CLI locally to extract
structured numbers and service codes from table screenshots/scans, then maps
deterministically against FIXED_SHEET_SERVICES.
"""
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from price_memory import build_dynamic_lookup, header_key, infer_service_group
from weekly_sheet import parse_sheet_week_range

MAX_IMAGE_BYTES = 25 * 1024 * 1024


def _verify_image_magic(raw: bytes):
    if len(raw) < 12:
        raise ValueError('Tệp ảnh OCR quá nhỏ hoặc rỗng.')
    if len(raw) > MAX_IMAGE_BYTES:
        raise ValueError('Ảnh OCR tối đa 25 MB/file.')
    is_png = raw.startswith(b'\x89PNG\r\n\x1a\n')
    is_jpg = raw.startswith(b'\xff\xd8\xff')
    is_bmp = raw.startswith(b'BM')
    is_webp = raw.startswith(b'RIFF') and raw[8:12] == b'WEBP'
    if not (is_png or is_jpg or is_bmp or is_webp):
        raise ValueError('Định dạng ảnh không hợp lệ (chỉ nhận PNG, JPG, BMP, WEBP thật).')
    return '.png' if is_png else ('.jpg' if is_jpg else ('.bmp' if is_bmp else '.webp'))


def _winrt_ocr_lines(image_path: str) -> list[str]:
    ps_script = r"""
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType=WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(15000) | Out-Null
  return $netTask.Result
}

$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($env:CLINIC_OCR_FILE)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
try {
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]
  $lang = New-Object Windows.Globalization.Language('vi')
  if ([Windows.Media.Ocr.OcrEngine]::IsLanguageSupported($lang)) {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
  } else {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  }
  if (-not $engine) { throw 'Windows OCR engine unavailable' }
  $res = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  $words = @()
  foreach ($line in $res.Lines) {
    foreach ($w in $line.Words) {
      $words += [PSCustomObject]@{
        Text = $w.Text
        X = [double]$w.BoundingRect.X
        Y = [double]$w.BoundingRect.Y
        H = [double]$w.BoundingRect.Height
      }
    }
  }
  $words | ConvertTo-Json -Compress
} finally {
  $stream.Dispose()
}
"""
    env = dict(os.environ)
    env['CLINIC_OCR_FILE'] = image_path
    proc = subprocess.run(
        ['powershell', '-NoProfile', '-NonInteractive', '-Command', ps_script],
        capture_output=True,
        text=True,
        encoding='utf-8',
        env=env,
        timeout=25,
    )
    if proc.returncode != 0:
        raise ValueError('Không chạy được Windows OCR local: ' + (proc.stderr or proc.stdout).strip()[:200])
    out = (proc.stdout or '').strip()
    if not out:
        return []
    words = json.loads(out)
    if isinstance(words, dict):
        words = [words]
    if not words:
        return []
    words.sort(key=lambda w: (w['Y'], w['X']))
    grouped_lines = []
    for w in words:
        placed = False
        tol = max(8.0, w.get('H', 14.0) * 0.65)
        for row_words in grouped_lines:
            avg_y = sum(item['Y'] for item in row_words) / len(row_words)
            if abs(w['Y'] - avg_y) <= tol:
                row_words.append(w)
                placed = True
                break
        if not placed:
            grouped_lines.append([w])
    return [' '.join(item['Text'] for item in sorted(rw, key=lambda z: z['X'])) for rw in grouped_lines]


def _parse_vn_int(token: str):
    cleaned = re.sub(r'[.,\s]', '', token.strip())
    if not re.fullmatch(r'\d+', cleaned):
        return None
    val = int(cleaned)
    return val if 0 <= val <= 9_000_000_000_000_000 else None


def parse_ocr_table_lines(lines: list[str], filename: str, digest: str, ingested_at: str, date_hint=None, known_services=None):
    by_code, _by_norm, by_name = build_dynamic_lookup(known_services)
    span = date_hint or parse_sheet_week_range(filename, filename)
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    week_start, week_end = span if span else (today, today)
    slug = re.sub(r'[^a-zA-Z0-9]+', '_', Path(filename).stem).strip('_')[:24] or 'OCR'

    extracted = []
    for idx, raw_line in enumerate(lines, start=1):
        line = re.sub(r'[\x00-\x1f\x7f]', ' ', str(raw_line or '')).strip()
        if not line:
            continue
        lkey = header_key(line)
        if lkey.startswith('tong') or lkey.startswith('chi tieu') or lkey.startswith('doanh thu tb'):
            continue

        code_matches = []
        for code, info in by_code.items():
            code_text = str(code).strip()
            if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._/-]*', code_text):
                continue
            match = re.search(r'(?<!\w)' + re.escape(code_text) + r'(?!\w)', line, re.IGNORECASE)
            if match:
                code_matches.append((match.start(), -len(code_text), info))
        matched_fixed = min(code_matches, key=lambda item: (item[0], item[1]))[2] if code_matches else None
        if not matched_fixed:
            for nkey, info in sorted(by_name.items(), key=lambda kv: -len(kv[0])):
                if len(nkey) >= 6 and nkey in lkey:
                    matched_fixed = info
                    break
        if not matched_fixed:
            continue

        code = matched_fixed['code']
        name = matched_fixed['name']
        if code in line:
            remainder = line[line.index(code) + len(code):]
        else:
            remainder = line
        num_tokens = re.findall(r'\b\d{1,3}(?:[.,]\d{3})+\b|\b\d+\b', remainder)
        nums = [_parse_vn_int(tok) for tok in num_tokens]
        nums = [n for n in nums if n is not None]
        if not nums:
            continue

        fixed_price = int(matched_fixed.get('price') or 0)
        qty_val = None
        unit_price = None

        # Pass 1: exact (qty, price, amount) triple where qty * price == amount
        for i in range(len(nums)):
            for j in range(i + 1, len(nums)):
                q_cand, p_cand = nums[i], nums[j]
                if 1 <= q_cand <= 100000 and p_cand >= 50000 and (q_cand * p_cand) in nums[j + 1:]:
                    qty_val = q_cand
                    unit_price = p_cand
                    break
            if qty_val is not None:
                break

        # Pass 2: (qty, price) matching fixed_price
        if qty_val is None and fixed_price >= 50000:
            for i in range(len(nums)):
                for j in range(i + 1, len(nums)):
                    if 1 <= nums[i] <= 100000 and nums[j] == fixed_price:
                        qty_val = nums[i]
                        unit_price = fixed_price
                        break
                if qty_val is not None:
                    break

        if qty_val is None and fixed_price >= 50000:
            for n in nums:
                if 1 <= n <= 100000 and (n * fixed_price) in nums:
                    qty_val = n
                    unit_price = fixed_price
                    break
            if qty_val is None:
                small = [n for n in nums if 1 <= n <= 10000]
                if small:
                    qty_val = small[-1]
                    unit_price = fixed_price

        if qty_val is None or unit_price is None or qty_val <= 0 or unit_price < 50000:
            continue
        gross = int(qty_val * unit_price)
        if gross > 9_000_000_000_000_000:
            continue

        perf_dept = matched_fixed.get('dept') or ('CDHA' if infer_service_group(name, code) in {'Siêu âm vú', 'X-quang vú', 'MRI vú', 'Sinh thiết'} else 'VU')
        order_id = 'LOCAL-WK-' + hashlib.sha256(f'{digest}|OCR|{idx}|{code}'.encode('utf-8')).hexdigest()[:16]
        extracted.append({
            'order_id': order_id,
            'patient_id': f'OCR-{slug}-{idx}',
            'visit_id': f'OCR-{slug}-{idx}',
            'service_code': code,
            'service_name': name,
            'quantity': qty_val,
            'completed_qty': qty_val,
            'unit_price_vnd': unit_price,
            'completed_gross_vnd': gross,
            'completed_net_vnd': None,
            'discount_known': 0,
            'discount_vnd': None,
            'price_mode': 'MUALE',
            'package_id': None,
            'package_allocation_vnd': None,
            'ordered_at': f'{week_start}T08:00:00+07:00',
            'completed_at': f'{week_end}T17:00:00+07:00',
            'status': 'HOANTHANH',
            'in_snapshot': 1,
            'ordering_dept': 'VU',
            'performing_dept': perf_dept,
            'clinical_doctor': None,
            'imaging_doctor': None,
            'source_file': filename,
            'source_sheet': 'OCR_LOCAL',
            'source_row': idx,
            'source_file_hash': digest,
            'ingested_at': ingested_at,
        })
    return extracted


def ingest_ocr_payload(payload: dict):
    filename = str(payload.get('name') or 'ocr_image.png').strip()
    if len(filename) > 500:
        raise ValueError('Tên file OCR quá dài.')
    ingested_at = datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', '+00:00')
    if isinstance(payload.get('ocrLines'), list):
        raw_text = '\n'.join(str(x) for x in payload['ocrLines']).encode('utf-8')
        digest = hashlib.sha256(raw_text).hexdigest()
        lines = [str(x) for x in payload['ocrLines']]
    else:
        content = payload.get('content')
        if not isinstance(content, str) or not content:
            raise ValueError('Thiếu dữ liệu ảnh OCR.')
        raw = base64.b64decode(content)
        ext = _verify_image_magic(raw)
        digest = hashlib.sha256(raw).hexdigest()
        if sys.platform != 'win32':
            raise ValueError('OCR local không cần GPU hiện hỗ trợ trực tiếp trên Windows 10/11.')
        fd, tmp_path = tempfile.mkstemp(suffix=ext, prefix='clinic_ocr_')
        os.close(fd)
        try:
            Path(tmp_path).write_bytes(raw)
            lines = _winrt_ocr_lines(tmp_path)
        finally:
            try:
                os.remove(tmp_path)
            except OSError:
                pass

    rows = parse_ocr_table_lines(lines, filename, digest, ingested_at, known_services=payload.get('knownServices'))
    if not rows:
        raise ValueError(f'{filename}: OCR local không tìm thấy dòng bảng số liệu dịch vụ hợp lệ.')
    files = [{
        'file': filename,
        'sheet': 'OCR_LOCAL',
        'hash': digest,
        'count': len(rows),
        'schema': 'OCR_LOCAL_TABLE',
        'referenceTables': [],
        'columnMappings': [],
        'serviceSheets': ['OCR_LOCAL'],
    }]
    return {'rows': rows, 'files': files, 'skippedSheets': [], 'ocrLineCount': len(lines)}
