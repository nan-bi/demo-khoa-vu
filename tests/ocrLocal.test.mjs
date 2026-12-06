import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {runPythonData} from '../backend/python-data.mjs';


test('Real PNG image OCR local (Windows WinRT OCR, zero GPU) extracts exact numbers',async(t)=>{
 if(process.platform!=='win32')return t.skip('Windows WinRT OCR test runs on Windows');
 const ps=`
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap(950, 190)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::White)
$font = New-Object System.Drawing.Font('Arial', 20, [System.Drawing.FontStyle]::Bold)
$g.DrawString('1  E45.02.0006  Tai kham vu  19  330000  6270000', $font, [System.Drawing.Brushes]::Black, 20, 30)
$g.DrawString('2  FA.04.0027  Sieu am tuyen vu 2 ben  92  568000  52256000', $font, [System.Drawing.Brushes]::Black, 20, 100)
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
[Convert]::ToBase64String($ms.ToArray())
`;
 const encoded=Buffer.from(ps,'utf16le').toString('base64');
 const b64=execFileSync('powershell',['-NoProfile','-NonInteractive','-EncodedCommand',encoded],{encoding:'utf8'}).trim();
 const res=await runPythonData('ocr-table',{name:'Bang_23-28 Nov_2026.png',content:b64});
 assert.equal(res.ok,true);
 assert.equal(res.value.rows.length,2);
 assert.equal(res.value.rows[0].service_code,'E45.02.0006');
 assert.equal(res.value.rows[0].completed_qty,19);
 assert.equal(res.value.rows[0].completed_gross_vnd,6270000);
 assert.equal(res.value.rows[1].service_code,'FA.04.0027');
 assert.equal(res.value.rows[1].completed_qty,92);
 assert.equal(res.value.rows[1].completed_gross_vnd,52256000);
});

test('Local OCR table parser extracts 100% exact structured numbers without AI hallucination',async()=>{
 const ocrLines=[
  'STT Mã dịch vụ Tên dịch vụ Số lượng Giá tiền Thành tiền',
  '1 E45.02.0006 Tái khám vú. 19 330.000 6.270.000',
  '2 E45.02.0001 Khám Vú (có hẹn). 81 690.000 55.890.000',
  '4 FA.04.0027 Siêu âm tuyến vú 2 bên. 92',
  'Tổng cộng 192 62.160.000',
  'Nhiễu văn bản không có mã dịch vụ 999999999'
 ];
 const res=await runPythonData('ocr-table',{name:'Bang_19-24 Oct_2026.png',ocrLines});
 assert.equal(res.ok,true);
 const rows=res.value.rows;
 assert.equal(rows.length,3);
 assert.equal(rows[0].service_code,'E45.02.0006');
 assert.equal(rows[0].completed_qty,19);
 assert.equal(rows[0].unit_price_vnd,330000);
 assert.equal(rows[0].completed_gross_vnd,6270000);

 assert.equal(rows[1].service_code,'E45.02.0001');
 assert.equal(rows[1].completed_qty,81);
 assert.equal(rows[1].completed_gross_vnd,55890000);

 // Row 4 only had quantity 92 in OCR; fixed tariff 568,000 is applied deterministically
 assert.equal(rows[2].service_code,'FA.04.0027');
 assert.equal(rows[2].completed_qty,92);
 assert.equal(rows[2].unit_price_vnd,568000);
 assert.equal(rows[2].completed_gross_vnd,92*568000);
});

test('Local OCR rejects non-image magic bytes',async()=>{
 const fakeBase64=Buffer.from('not-an-image-payload-at-all').toString('base64');
 await assert.rejects(()=>runPythonData('ocr-table',{name:'fake.png',content:fakeBase64}),/Định dạng ảnh không hợp lệ/);
});
