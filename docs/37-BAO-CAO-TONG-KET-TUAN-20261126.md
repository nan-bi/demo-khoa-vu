# Báo Cáo Tổng Kết Tuần — Dự Án Dashboard & Speech-to-Text Khoa Một (Clinic)

- **Kỳ báo cáo:** 19/11/2026 – 26/11/2026
- **Kho mã nguồn:**
  - `origin`: https://github.com/nan-bi/VMTC-KHOA-VU
  - `demo`: https://github.com/nan-bi/demo-khoa-vu
- **Nhánh & Commit mới nhất:** `main` (`12c3ab5`)

---

## 1. Các hạng mục đã hoàn thành trong tuần

### 1.1. Nâng cấp Speech-to-Text (PhoWhisper-small INT8 · Offline)
- **Tối ưu thu âm trong môi trường nhiễu nặng & micro yếu (`9fc1e21`):**
  - Bổ sung bộ lọc thông cao Biquad 85 Hz, Adaptive Noise Floor, AGC và ranh giới ngắt câu 450 ms trên trình duyệt (`src/features/speech/local-dictation.mjs`).
  - Khử nhiễu tần số thấp/DC và tăng gain động bằng NumPy trong `scripts/speech-server.py`; tinh chỉnh tham số VAD trong `scripts/speech_config.py`.
- **Chuẩn hóa thuật ngữ y khoa & giọng 3 miền Bắc – Trung – Nam (`d08cfe1`, `49e074c`):**
  - Xây dựng `scripts/speech_postprocess.py`: chuẩn hóa đơn vị đo (`mm`, `cm`, `µm`, `×`), thuật ngữ (`BI-RADS`, `Doppler`, `sinh thiết`, `giải phẫu`...), xử lý lỗi phát âm đặc thù 3 miền và phát hiện ảo giác lặp từ/thiếu dấu tiếng Việt.
  - Mọi thay đổi đều được ghi log vào `corrections[]`, không tự sửa ngầm nội dung lâm sàng.
- **Cảnh báo độ tin cậy & Đối chiếu 1 chạm cho thư ký y khoa (`c545079`, `49e074c`):**
  - Hiển thị ngay trên màn hình đọc kết quả (`src/features/speech/main.jsx`): mức độ tin cậy (`%`), vùng giọng phát hiện, đối chiếu bản gốc vs bản chuẩn hóa cùng 2 nút **`✓ Xác nhận đúng`** và **`↶ Khôi phục bản gốc`**.
- **Khung huấn luyện LoRA offline theo giọng bác sĩ (`49e074c`):**
  - Tạo script `scripts/finetune-phowhisper.py` và tài liệu hướng dẫn `docs/36-HUAN-LUYEN-GIONG-NOI-VUNG-MIEN.md`.

### 1.2. AI Phân loại Dịch vụ Doanh thu & Kiểm soát sai sót (`d08cfe1`, `49e074c`)
- **Nhận diện nhóm dịch vụ từ lời đọc:** Thêm `detectServiceFromSpeech()` và `SERVICE_SPEECH_PATTERNS` trong `src/features/intelligence/revenueAI.mjs`.
- **Cảnh báo tin cậy thấp & So sánh tức thì:** Đặt ngưỡng `CONFIDENCE_THRESHOLD = 0.75` (`needs_review = true` nếu chưa có căn cứ hoặc điểm AI `< 75%`); bổ sung banner cảnh báo và cột **So sánh AI vs Nguồn** ngay cạnh cột **Xác nhận để học** trong `src/features/reports/RevenueAI.jsx`.

### 1.3. Lưu trữ bền vững & Sao lưu/Khôi phục toàn bộ dữ liệu (`12c3ab5`)
- **Khắc phục giới hạn 5 MB của `localStorage`:** Bổ sung `src/features/reports/workspaceIdb.mjs` và nâng cấp `src/features/reports/reportStore.mjs` để tự động lưu dữ liệu lớn vào IndexedDB ở chế độ trình duyệt, song song với SQLite (`backend/data/clinic.sqlite` hiện lưu 16.354 dòng / 51 lần nhập) ở chế độ máy chủ nội bộ.
- **Tự động nhận diện kỳ dữ liệu & Sao lưu 1 chạm:** Thêm `src/features/reports/workspaceBackup.mjs` và nút **Sao lưu toàn bộ (`.clinic.json`)** / **Khôi phục từ bản sao lưu** trong `src/main.jsx`; tự động chọn ngày dữ liệu mới nhất khi mở lại Dashboard.

### 1.4. Bảo mật hệ thống, Tài liệu & Làm sạch mã nguồn (`0ee6993`, `00398fd`, `8fb09c5`, `1917884`)
- Siết chặt bảo mật full-stack: CSP, rate limiting 2 lớp, chính sách mật khẩu NIST, vòng đời session và `SQLite secure_delete`.
- Viết lại `README.md` đầy đủ kiến trúc, bảo mật và luồng Speech-to-Text.
- Loại bỏ code thừa, gộp regex và tái cấu trúc test helper gọn gàng.

---

## 2. Kết quả kiểm thử & chất lượng hiện tại

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| Kiểm thử Node.js (`npm test`) | **283 / 283** passed (0 fail) | Bao gồm test sao lưu/khôi phục mới |
| Kiểm thử Python (`unittest`) | **90 / 90** passed (0 fail) | Chạy tại `49e074c`; không sửa file Python ở `12c3ab5` |
| Kiểm toán doanh thu (`npm run audit`) | **passed: true** (2.700 dòng, 182 đối chiếu) | Sai số tương đối tối đa: **0%** |
| Đóng gói (`npm run build`) | Thành công (`vite build` trong `12.99s`) | Đầy đủ `index.html`, `speech.html`, `speech-training.html` |
| Đồng bộ GitHub | Đã push `main` (`12c3ab5`) | Đồng bộ cả `VMTC-KHOA-VU` và `demo-khoa-vu` |

---

## 3. Kế hoạch đề xuất tuần tới
1. Thu thập 200–500 câu ghi âm thực tế (đã ẩn danh) của bác sĩ 3 miền qua `speech-training/` để chạy fine-tune LoRA bằng `scripts/finetune-phowhisper.py`.
2. Thực nghiệm bấm giờ thao tác thư ký y khoa khi đông bệnh nhân với tính năng cảnh báo inline 1 chạm và xuất/nạp file `.clinic.json` trên máy thực tế.
