# Đề xuất nhu cầu phát triển TC-14 — Khoa Một

Ngày lập: 17/11/2026. Phạm vi: một người phát triển, thử ba tháng. Đây là dự toán xin duyệt, chưa mua tài khoản/thiết bị, chưa bật billing/API.

Ưu tiên trước mắt là dashboard báo cáo hoạt động/doanh thu: khoa xác nhận danh mục, giá, quy tắc gói và bộ chuẩn đối chiếu độc lập; xử lý nguồn xung đột trước chốt; thử quy trình với người dùng và đo thời gian trước/sau. Chưa có bằng chứng nghiệm thu sai số tài chính dưới 0,05%.

Speech-to-text là giai đoạn tiếp theo: cần thu giọng thật qua micro dự định dùng, trước mắt ca giả; bác sĩ duyệt bản chép nguyên văn và đánh giá trên tập giữ riêng. Mua Claude/Codex không huấn luyện hoặc tự sửa độ chính xác của model ASR local. Chưa đề nghị mua GPU riêng, dùng API nhận dạng cloud hay chuyển kho ca speech sang máy chủ.

| Khoản | Dự toán |
|---|---:|
| Claude Pro, thanh toán tháng: 20 USD | 540.000 đ/tháng |
| ChatGPT Pro 100 có Codex: 100 USD | 2.700.000 đ/tháng |
| Tổng hai thuê bao | 3.240.000 đ/tháng |
| Ba tháng | 9.720.000 đ |
| Dự phòng tổng hợp 10% | 972.000 đ |
| **Phương án A — xin duyệt trước** | **10.692.000 đ / 3 tháng** |
| Micro tùy chọn, trần mua một lần | 1.000.000 đ |
| Ổ sao lưu tùy chọn, trần mua một lần | 1.500.000 đ |
| **Phương án B — cả hai thiết bị, dự phòng 10% trên tổng** | **13.442.000 đ / 3 tháng** |

Tỷ giá 27.000 VND/USD là giả định để lập ngân sách, không phải tỷ giá ngân hàng đã xác minh. Khoản 10% là dự phòng thuế/phí/tỷ giá, không phải khẳng định thuế suất. Giá thực trả cần kiểm tra tại checkout. Thiết bị là trần dự toán, chưa có báo giá; chỉ mua nếu không tận dụng được thiết bị hoặc lưu trữ IT hiện có. Pro 200 thay Pro 100 tăng 2.700.000 đ/tháng; không mua đồng thời hai gói OpenAI. Không cộng gói ChatGPT Plus bên cạnh Pro.

Server, SQLite, GPU và nhân lực ghi 0 tiền thuê ngoài trong phương án tận dụng/cấp nội bộ; điều này không có nghĩa hạ tầng đã được cấp hoặc công sức không có chi phí. Nếu phải mua PC, thuê ngoài, trả công gán nhãn, tích hợp HIS hoặc triển khai vận hành chính thức, cần lập phạm vi/báo giá riêng. Không cộng trùng 20 GB SQLite với SSD server. Chưa có căn cứ ước tính chi phí vận hành bệnh viện đầy đủ.

Nguồn giá công khai được đối chiếu ngày lập:

- [Claude](https://claude.com/pricing): Pro 20 USD/tháng, có Claude Code.
- [Các mức ChatGPT Pro](https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers): 100/200/500 USD/tháng.
- [Codex](https://chatgpt.com/codex/pricing/): nằm trong gói ChatGPT tương ứng, có giới hạn sử dụng.

Bằng chứng dự án đã đọc: backend/README.md, docs/31-KIEM-TRA-TRUOC-KHI-CAP-NHAT-GIT.md, speech-test-data/BAO-CAO.md và bàn giao v8. Không chạy lại test/build ứng dụng khi lập dự toán.

XLSX có bốn sheet: dòng tài nguyên theo mẫu, khai báo dự án, dự toán ba tháng và nguồn/giả định. Hai tệp TSV không có header dùng để dán đúng cột của Google Sheets; không dán lên dòng nhóm khác. Các trường số thành viên, nhóm trưởng/PO, người đăng ký/email, link hồ sơ Gate 1 cần người dùng xác nhận; không bịa danh tính hoặc trạng thái đã được phê duyệt.
