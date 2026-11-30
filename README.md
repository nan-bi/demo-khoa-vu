# Dashboard Khoa Vú · VMTC-KHOA-VU

Hệ thống Dashboard vận hành & Báo cáo giao ban nội bộ cho **Khoa Vú VMTC**, được thiết kế tối ưu cho **máy tính văn phòng bệnh viện cấu hình thấp (không cần card đồ họa GPU)**:

- **Không dùng AI Local sinh số liệu:** Toàn bộ đầu vào (Excel, CSV và ảnh chụp bảng số liệu qua **OCR Local**) đều được bóc tách bằng **quy tắc định dạng cố định + kiểm tra toán học chính xác 100%**, loại bỏ hoàn toàn rủi ro bịa số (*hallucination*) và không tốn RAM/GPU.
- **Tách riêng Voice / TTS sang Cloud Voice-Only:** Chức năng đọc kết quả siêu âm (STT) và đọc lại văn bản (TTS) chạy tách biệt qua cơ chế **Cloud Voice-Only**, **chỉ truyền luồng giọng nói** — tự động chặn và ẩn tuyệt đối mọi thông tin định danh bệnh nhân (`PID`, `Họ tên`, `Mã lượt`, `Mã chỉ định`) ngay trên trình duyệt.

---

## 1. Kiến trúc & Tính năng cốt lõi

### 1.1. Nhập số liệu chuẩn xác 100% (Excel / CSV + OCR Local không cần GPU)
- **Đọc đa sheet tuần độc lập (`importStages.mjs`, `ingestion.py`):**
  - Tự động nhận diện từng sheet tuần (ví dụ `19-24 Oct`, `26-31 Oct`, `02-07 Nov_BS Trinh`, `9 - 14 Nov`, `16 - 21 Nov`, `23 - 28 Nov`).
  - **Tuần nào tính đúng tuần ấy**, tách riêng từng file/sheet, chống cộng dồn chồng chéo giữa các file hoặc các tuần.
- **OCR Local nhẹ cho ảnh bảng số liệu (`backend/python/ocr_table.py`):**
  - Hỗ trợ nạp trực tiếp ảnh chụp bảng số liệu (`.png`, `.jpg`, `.bmp`, `.webp`) bằng nhân **Windows Media OCR** có sẵn trên Windows 10/11 (0 MB tải model, không cần GPU, tốc độ `< 1 s`).
  - Tự động đối chiếu với **155 mã dịch vụ & đơn giá cố định** (`fixedSheetServices.json`), kiểm tra khớp `Số lượng × Giá tiền = Thành tiền`, tuyệt đối không suy đoán hay bịa số.
- **Công thức Tổng doanh thu đủ 4 bảng chuẩn như Excel:**
  1. **Bảng 1:** Dịch vụ chính Ngoại trú PK Vú + Khác + Chỉ định khác + Xét nghiệm máu + UpSale KSKTQ.
  2. **Bảng 2:** Gói KSKTQ (Siêu âm & X-Quang 2D/3D Tầng 4 & 7 tầng).
  3. **Bảng 3:** Điều trị Nội trú Khoa Vú (`Tổng doanh thu nội trú − Dược − VTTH`).
  4. **Bảng 4:** Chuyên khoa khác (`CK khác`: X-Quang 2D/3D, Siêu âm, MRI, Khác).
  - Nếu đẩy lên một sheet mới chưa tính sẵn `Số lượng`, `Giá tiền` hoặc `Thành tiền`, hệ thống tự cộng lượt từ các cột bác sĩ, tra đơn giá cố định và tính ra doanh thu ngay lập tức.

### 1.2. Tổng quan & Bộ lịch Giai đoạn Tuần / Theo Tháng
- **Bộ chọn lịch trực quan (`DateControls.jsx`):**
  - **`Giai đoạn tuần`:** Chọn trực tiếp từng tuần (`Thứ 2 – Chủ nhật`) trên lịch kèm nút chuyển nhanh Tuần trước / Tuần sau.
  - **`Theo tháng`:** Mở bảng lịch chọn trọn tháng (`Tháng MM/YYYY`) để xem tổng hợp cả tháng.
- **Phân bổ Khoa Vú & Khoa khác (`PerformingQuickBar.jsx`, `AllRevenuePanel.jsx`):**
  - Lọc nhanh 1 chạm hoặc trỏ chuột xem ngay doanh thu & danh sách dịch vụ theo **Tất cả**, **Khoa Vú trực tiếp thực hiện**, **Các khoa khác thực hiện**, kèm biểu đồ cột trực quan và kho dữ liệu nguồn ở cuối trang.

### 1.3. Báo cáo Giao ban Chuẩn 22 Slide Khoa Vú VMTC (`StandardGiaoBanReport.jsx`)
- Gắn cố định mẫu **22 slide giao ban chuẩn**:
  - **Slide 1–3:** Bìa giao ban, Doanh thu thực đạt 4 nguồn so với Chỉ tiêu năm & TB tuần 6 tháng đầu năm, Cơ cấu dịch vụ phát sinh.
  - **Slide 4–8:** Tình hình chung Siêu âm & X-Quang, UpSale cận lâm sàng, Ma trận chỉ định chuyên sâu theo Bác sĩ lâm sàng, Tổng lượt khám & Tỷ lệ tái khám.
  - **Slide 9–11:** Cận lâm sàng theo nguồn (`PK Vú`, `CK Khác`, `SKTQ`), Phẫu thuật & Thủ thuật Can thiệp (`VAE`, `VABB`, `FNA`, `CNB`, `CAS`, `Hút Abces`, `Định vị/Marker`...), Công việc Bác sĩ CĐHA.
  - **Slide 12–22:** Trực nội trú, Bệnh nhân theo dõi/phẫu thuật, Sự cố, Đào tạo, Lịch làm việc tuần, Lịch trực trưa, Lịch khám SKTQ, Việc cần làm.
- **Hỏi Chỉ tiêu Năm & Xác nhận Doanh thu lần cuối trước khi xuất:**
  - Trước mọi thao tác xuất (**PowerPoint 22 Slide `.pptx`**, **Excel `.xlsx`**, **In / Lưu PDF**), hệ thống bật hộp thoại hỏi **`"Chỉ tiêu năm là bao nhiêu?"`**, cho phép nhập **Chỉ tiêu cả Năm** (tự chia 52 tuần) hoặc **Chỉ tiêu Tuần**, kiểm tra/sửa lại Doanh thu thực đạt lần cuối rồi mới tính toán các chỉ số `% đạt chỉ tiêu` để xuất file.

### 1.4. Module Voice & TTS tách riêng — Cloud Voice-Only (`cloudVoice.mjs`)
- Thiết kế riêng cho máy văn phòng bệnh viện không có card đồ họa:
  - **Chế độ mặc định `Cloud Voice-Only`:** Sử dụng luồng nhận dạng giọng nói & đọc lại văn bản (`Cloud STT / Cloud TTS`) trực tiếp qua trình duyệt mà không cần nạp model AI nặng vào RAM/CPU.
  - **Bảo vệ dữ liệu bệnh nhân (`assertVoiceOnlyPayload`, `redactPhiForCloudTts`):** Chặn cứng mọi trường định danh (`pid`, `patient_id`, `name`, `visit`, `order`, `phone`) và tự động xóa/ẩn mã số, họ tên bệnh nhân khỏi văn bản trước khi đọc TTS. Hồ sơ ca bệnh vẫn chỉ lưu cục bộ trên máy bệnh viện.

---

## 2. Yêu cầu hệ thống & Cài đặt

- **Máy tính văn phòng thông thường:** CPU phổ thông, RAM từ `4 GB`, **không yêu cầu GPU rời**.
- **Node.js:** `>= 22.14` (kèm `npm`)
- **Python:** `3.12` (chạy bộ đọc Excel & Windows OCR local)
- **Trình duyệt:** Chrome hoặc Edge

```powershell
git clone https://github.com/nan-bi/VMTC-KHOA-VU.git
cd VMTC-KHOA-VU
npm ci
.\CAI-DAT-DU-LIEU-PYTHON.cmd
npm run build
```

---

## 3. Khởi chạy hệ thống

### 3.1. Tạo tài khoản và chạy Dashboard (Chế độ nhẹ mặc định — Không AI Local)

```powershell
node backend/manage.mjs create-user
node scripts/start-dashboard-speech.mjs
```

Hoặc dùng `TAO-TAI-KHOAN.cmd` và `CHAY-BACKEND.cmd`, sau đó mở trình duyệt tại **`http://127.0.0.1:4180/`**:

| Cổng | Thành phần | Vai trò |
| :--- | :--- | :--- |
| `4180` | Dashboard Backend (Node.js + SQLite + OCR Local) | Xác thực, phân quyền, đọc Excel/OCR, tính doanh thu & xuất Giao ban |
| `4173` | Giao diện Ghi kết quả Siêu âm (Cloud Voice-Only) | Thu giọng đọc, đọc lại Cloud TTS (chỉ gửi voice), lưu nháp cục bộ |

*(Tùy chọn: Nếu máy trạm chuyên dụng đã cài `.speech-venv` và muốn bật thêm server offline cổng `4181`, có thể tắt bằng biến môi trường `DISABLE_LOCAL_AI=1` để luôn ép chạy chế độ nhẹ).*

---

## 4. Bảo mật & Toàn vẹn dữ liệu

- **Xác thực & Phiên (`backend/auth.mjs`):** Băm mật khẩu `scrypt` ($N=16384, r=8, p=1$), tối thiểu 12 ký tự (NIST SP 800-63B), giới hạn tối đa 5 phiên/tài khoản, chống brute-force theo cả IP và tài khoản.
- **Chống Cross-Site & Formula Injection (`backend/server.mjs`, `exportSanitizer.mjs`):**
  - Chặn mọi request `/api/*` có `Sec-Fetch-Site: cross-site` (`403`), kiểm tra chặt `CSRF`, `Origin`, `Host` và `Content-Security-Policy`.
  - Vô hiệu hóa thực thi công thức độc hại (`=`, `+`, `-`, `@`) khi xuất file Excel (CWE-1236) và làm sạch tên file chống path traversal.
- **Bảo vệ thông tin định danh bệnh nhân (PHI):**
  - Không lưu thông tin bệnh nhân theo dõi vào `localStorage` dài hạn trên máy dùng chung.
  - Khóa cứng `assertVoiceOnlyPayload` đảm bảo không có bất kỳ trường định danh bệnh nhân nào đi kèm luồng Cloud Voice.

---

## 5. Kiểm thử & Đóng gói

```powershell
# Chạy toàn bộ bộ kiểm thử tự động (Excel, OCR Local, Cloud Voice PHI Guard, Doanh thu & Bảo mật)
npm test

# Kiểm toán độ chính xác số học doanh thu (sai số 0%)
npm run audit

# Build giao diện production
npm run build
```
