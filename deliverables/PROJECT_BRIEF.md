# Project Brief — Nhóm A

> Status: v1.3 · 05/12/2026 · **v1.3:** §3 ghi chế độ Cloud Voice trong code; §5 thêm mục 8; §6 dẫn kết quả đo speech 05/12 · Phạm vi: bối cảnh và định hướng. Số đo chi tiết: [FIELD_RESEARCH.md](FIELD_RESEARCH.md). Tính năng: [PRD.md](PRD.md).

## 1. Bối cảnh

- **Chương trình:** AI Exploration Sprint 6 tuần (29/10–11/12/2026). Sàng lọc hằng tuần 20/11, 27/11, 04/12. Đầu ra 11/12: *prototype đã thử, kết quả đo được, kế hoạch ra sản phẩm* (KB 27/10).
- **Đơn vị:** Nhóm A (một khoa lâm sàng của bệnh viện), làm việc ở khu A. Luồng khám đi qua khu A, khu B (SKTQ) và khu C (VIP).
- **Nhóm:** TC-14, hai thành viên (PM/BA và PO/Tech Lead). Mentor tại khoa là Trưởng khoa, người giao bài toán từ ngày 29/10.
- **Tên dự án:** dùng mã nhóm TC-14; tên đề tài trong danh mục chương trình (DM17) và trong báo cáo Gate 1 lưu ngoài repo. Loại dự án: *Data Automation & Voice Scribe*.
- **Quy định dữ liệu:** ba tuần đầu chỉ quan sát; chỉ dùng dữ liệu giả lập hoặc công khai; không chụp ảnh, không ghi âm, không sao chép thông tin người bệnh (T2, KB 27/10).

## 2. Hai bài toán

| | Vấn đề 1 — Báo cáo doanh thu tuần (ưu tiên) | Vấn đề 2 — Ghi kết quả siêu âm từ lời đọc |
|---|---|---|
| Phát biểu (T2) | Cần một cách để tổng hợp số liệu tuần từ nhiều trang hệ thống vào file Excel doanh thu và slide giao ban cho thư ký khoa, nhằm giảm thời gian làm báo cáo và giảm số chỗ số liệu bị hỏi lại khi giao ban | Cần một cách để chuyển lời bác sĩ đọc kết quả siêu âm thành văn bản cho thư ký phòng siêu âm, nhằm rút ngắn đoạn đọc–ghi và giảm số lần hỏi lại |
| Người gặp khó | Thư ký khoa; bác sĩ trình bày giao ban | Thư ký phòng siêu âm; bác sĩ siêu âm |
| Baseline | ~290 phút/tuần cho các bước đã đo; 3 chỗ lệch hoặc bị hỏi trong ~10 phút số liệu giao ban | Đoạn đọc–ghi ~10,5 phút/ca ở khu A (2–19), ~5 phút/ca ở khu B; ~17 ca/ngày |
| Nguyên nhân gốc | Chưa có cấu trúc dữ liệu chuẩn tách nhập liệu, danh mục quy tắc và báo cáo; chưa có bước chốt số và đối chiếu nguồn | Bác sĩ vừa thao tác đầu dò vừa đọc; thư ký vừa ghi vừa làm việc khác; kết quả chi tiết dài, có thể song ngữ |
| Kết quả check trùng 15/11 | TC-14 là **một dự án gộp hai vấn đề**; phần trùng nằm ở speech | **Trùng một phần** với một hệ thống đã có trong bệnh viện; **được phép tiếp tục** |
| Trạng thái code (BCKT 26/11, MN 28/11) | Dashboard local, nhập file, bóc tách gói, đối soát, xuất Excel/PPT; sao lưu và khôi phục bằng một tệp; bản 28/11 thêm cảnh báo PID trùng khác tên/ngày sinh, kiểm tra đơn giá bất thường, khối doanh thu toàn khoa. Phạm vi Nhóm A vẫn theo khoa chỉ định, lệch BR-02 | Module "Vú Voice" chạy PhoWhisper-small local, lọc nhiễu, chuẩn hoá đơn vị, thuật ngữ và lỗi theo giọng vùng miền có ghi log, hiện mức tin cậy ước tính; chưa có cảnh báo bên vú. WER 19,8% trên 9 đoạn giọng máy (PW 18/11), chưa thử giọng người |
| Hướng tiếp theo | Cập nhật quy tắc theo BC 16/11, đo thử | Xây bộ dữ liệu giả: mẫu kết quả từ quan sát → người thân đọc, thu âm: [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md) |

## 3. Giải pháp hiện tại

Một công cụ **chạy local trên máy**, không kết nối hệ thống bệnh viện, không gửi dữ liệu ra dịch vụ AI bên ngoài (ĐXN 16/11):

```
Nhập file Export → Kiểm tra, chuẩn hoá → Phân loại theo quy tắc → Tính toán → Đối soát → Xuất Excel / PPT giao ban
```

Phần mềm tính số theo quy tắc. Mô hình AI local chỉ **gợi ý phân loại** cho dòng chưa có ánh xạ rõ; dòng chưa đủ căn cứ vào danh sách chờ xác nhận. Chi tiết: [PRD.md](PRD.md).

**Ngoại lệ trong code (từ 30/11):** phần speech có thêm chế độ Cloud Voice, nhận dạng giọng nói bằng dịch vụ của trình duyệt, nên âm thanh rời khỏi máy. Màn hình chọn chế độ này mặc định khi trình duyệt hỗ trợ. Nhóm và mentor chưa chấp thuận ([GAP_ANALYSIS.md C6](GAP_ANALYSIS.md), [RISK_ANALYSIS.md R22](RISK_ANALYSIS.md)).

## 4. Ràng buộc cốt lõi

1. Không truy cập, sửa hoặc kết nối phần mềm đang vận hành (HIS (OH), Report, EMR, eForm, PACS, Imaging).
2. Số liệu do quy tắc tính; AI không tự quyết giá hoặc doanh thu.
3. Mọi kết quả cần người có trách nhiệm kiểm tra trước khi dùng; không dùng để quyết toán, thu phí hoặc quyết định điều trị.
4. Quy tắc tính doanh thu phải được Trưởng khoa xác nhận bằng văn bản trước khi áp dụng cho báo cáo chính thức.
5. Ghi âm chỉ khi có đồng ý của bác sĩ và người bệnh; dữ liệu thật chỉ được cấp ở gate cuối (quy định chương trình). Vì vậy bộ dữ liệu speech do **người thân của nhóm** đọc văn bản giả lập, có giấy đồng ý; không ghi âm bác sĩ, người bệnh hay ca khám thật.

## 5. Việc cần quyết định (cập nhật 05/12)

| # | Việc | Ai quyết | Tài liệu |
|---|---|---|---|
| 1 | Duyệt mẫu kết quả siêu âm giả lập (kỹ thuật, mô tả, kết luận) trước khi thu âm | Mentor tại khoa | [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md) |
| 2 | Xác nhận quy tắc doanh thu theo bản mới nhất (BC 16/11; phần không đổi giữ bản cũ) | Trưởng khoa | [RULES_SIGNOFF.md](RULES_SIGNOFF.md) · [BUSINESS_RULES.md](BUSINESS_RULES.md) |
| 3 | Ký đơn xin xác nhận (**đã ký**, bản scan trong hồ sơ Gate 1) | Trưởng khoa | ĐXN 16/11 |
| 4 | Đo lại một tuần báo cáo có công cụ hỗ trợ (dự kiến tuần 30/11–04/12) | Nhóm, thư ký | [USER_TEST_PLAN.md](USER_TEST_PLAN.md) |
| 5 | Giải đáp các điểm từ quan sát 25–26/11: mốc "xong", ca đọc 1 bên, ngôn ngữ kết quả cho khách nước ngoài, khách có 2 PID | Khoa | [DISCOVERY_FINDINGS.md §5](DISCOVERY_FINDINGS.md) (Q9–Q12) |
| 6 | Có dùng giọng bác sĩ thật để tinh chỉnh mô hình speech không (code 25/11 đã có script cho việc này); nếu có thì khi nào, với đồng ý nào | Cả nhóm, mentor | [RISK_ANALYSIS.md R19](RISK_ANALYSIS.md) |
| 7 | Xem 3 quy tắc xử lý số do công cụ tự đặt (làm tròn từng dòng, thiếu giá không tính 0, không gộp khách chỉ vì trùng PID) | Trưởng khoa | [RULES_SIGNOFF.md mục G](RULES_SIGNOFF.md) |
| 8 | Có cho dùng chế độ Cloud Voice (gửi âm thanh tới dịch vụ nhận dạng của trình duyệt) không; nếu không, đổi mặc định sang Local | Cả nhóm, mentor | [RISK_ANALYSIS.md R22](RISK_ANALYSIS.md) |

## 6. Trạng thái với chương trình

- **Sàng lọc giữa kỳ đợt 1 (20/11):** 73/100, xếp loại B. Mentor ghi nhận khảo sát thực địa nghiêm túc, bài toán đối soát doanh thu tuần có ý nghĩa thực tiễn, có số liệu hiện trạng, nhật ký quan sát, xác nhận của Trưởng khoa và KPI định lượng; năng lực phân tích nghiệp vụ và tài liệu là điểm mạnh. Nhận xét không nêu điểm cần sửa (SL 20/11).
- **Đợt 2 (27/11):** nộp hồ sơ cập nhật: tên đề tài theo danh sách kết quả sàng lọc (lưu ngoài repo), bổ sung quan sát 21–26/11 và kết quả kiểm thử kỹ thuật 26/11.
- **Còn thiếu:** số đo với người dùng tại khoa; xác nhận quy tắc doanh thu của Trưởng khoa; số đo speech trên giọng người (KQ 05/12 đo trên bộ ghi âm giả lập, chưa ghi người đọc: [PRD.md §2.3](PRD.md)).

## Tài liệu liên quan

[DISCOVERY_FINDINGS.md](DISCOVERY_FINDINGS.md) · [BUSINESS_PROCESS.md](BUSINESS_PROCESS.md) · [GAP_ANALYSIS.md](GAP_ANALYSIS.md) · [KPI_ROI.md](KPI_ROI.md)
