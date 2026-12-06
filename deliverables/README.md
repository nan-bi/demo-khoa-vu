# Tài liệu BA — Nhóm A (TC-14)

> Status: v1.6 · 05/12/2026 · **v1.6:** đối chiếu phần speech: chế độ Cloud Voice có trong code từ 30/11, mặc định khi trình duyệt hỗ trợ, v1.5 chưa ghi ([GAP_ANALYSIS.md §11](GAP_ANALYSIS.md), RISK R22); kết quả đo speech 05/12 (KQ 05/12) và các sửa trên nhánh speech chưa merge (MN-S 05/12). GAP_ANALYSIS v1.5, PRD v1.6, KPI_ROI v1.3, RISK_ANALYSIS v1.4, USER_STORIES v1.5, GLOSSARY v1.3, PROJECT_BRIEF v1.3. Quy tắc nghiệp vụ không đổi. **v1.5:** đối chiếu code bản 05/12 trong repo này (`38357f6`, mã MN 05/12): GAP_ANALYSIS v1.4 thêm §10 (chỗ code tính khác CT-BS; màn hình 7 bảng khác mẫu giao ban), BUSINESS_RULES v2.4 cập nhật cột Code và thêm CR-05 – CR-09, PRD v1.5 thêm F20–F23, USER_STORIES v1.4, DATA_DICTIONARY v2.3, RULES_SIGNOFF v1.3. Quy tắc nghiệp vụ không đổi. **v1.4:** công thức tính của bác sĩ khoa (CT-BS) là chuẩn tính toán ([BUSINESS_RULES.md §10](BUSINESS_RULES.md)); khung bảng số liệu tuần và mẫu giao ban 22 slide ([DATA_DICTIONARY.md §1.1–§1.2](DATA_DICTIONARY.md)). Repo chỉ ghi cấu trúc và công thức, không có số liệu · Tổng hợp từ 16 ngày quan sát 29/10–26/11 (15 báo cáo ngày và buổi 29/10 trong T1), báo cáo tuần 1–4, kết quả sàng lọc giữa kỳ 20/11, báo cáo kỹ thuật 26/11, đơn xin xác nhận 16/11, kết quả check trùng 15/11 và mã nguồn ở repo cũ của nhóm. **Từ v1.3, trạng thái code đối chiếu bản 28/11 (commit `9f11af1`)**: PM/BA đọc code và chạy lại bộ kiểm thử ngày 28/11 (mã MN 28/11). Logic phạm vi và bóc tách gói không đổi so với `a03239e`; phần thêm mới ghi ở [PRD.md §2](PRD.md) và [GAP_ANALYSIS.md §5, §9](GAP_ANALYSIS.md). Các chỗ dẫn tên file code (`revenueAI.mjs`…) là theo repo cũ; bản code tổng quát trong repo này đã thay đổi, cần đối chiếu lại. Chưa được khoa xác nhận.

> **Ẩn danh:** bộ tài liệu BA thay tên đơn vị bằng **Nhóm A**; vị trí thay bằng **khu A** (nơi khoa làm việc), **khu B** (khu SKTQ), **khu C** (khu VIP). Bảng đối chiếu và bản đầy đủ lưu ngoài repo, trong thư mục nội bộ của nhóm.

Bộ tài liệu này là **nguồn chính về nghiệp vụ** của dự án. Tài liệu kỹ thuật (cài đặt, vận hành, kiểm thử) nằm trong [`README.md`](../README.md) gốc.

Mỗi thông tin chỉ có **một nguồn chính**. Tài liệu khác dẫn link tới đó, không chép lại:

| Thông tin | Nguồn chính |
|---|---|
| Quy tắc tính doanh thu, trạng thái xác minh | [BUSINESS_RULES.md](BUSINESS_RULES.md) |
| Số đo baseline (phút, ca, lần lệch) | [FIELD_RESEARCH.md §3](FIELD_RESEARCH.md) |
| Báo cáo và code giống/khác nhau ở đâu | [GAP_ANALYSIS.md](GAP_ANALYSIS.md) |
| Phạm vi và trạng thái từng tính năng | [PRD.md §2](PRD.md) |
| Trường dữ liệu và file nguồn | [DATA_DICTIONARY.md](DATA_DICTIONARY.md) |
| Chỉ số thành công, ROI | [KPI_ROI.md](KPI_ROI.md) |

## 1. Nghiệp vụ — What & Why

| Tài liệu | Nội dung |
|---|---|
| [PROJECT_BRIEF.md](PROJECT_BRIEF.md) | Bối cảnh, hai bài toán, phạm vi, ràng buộc, trạng thái với chương trình |
| [FIELD_RESEARCH.md](FIELD_RESEARCH.md) | Nhật ký 16 ngày quan sát (19 lượt), phỏng vấn, bảng số đo baseline |
| [DISCOVERY_FINDINGS.md](DISCOVERY_FINDINGS.md) | Stakeholder, điểm nghẽn, nguyên nhân gốc, câu hỏi còn mở |
| [BUSINESS_PROCESS.md](BUSINESS_PROCESS.md) | Quy trình hiện tại (as-is) và đề xuất (to-be), RACI, lịch tuần |
| [BUSINESS_RULES.md](BUSINESS_RULES.md) | Quy tắc doanh thu **hiện hành** (bản mới nhất BC 16/11, phần không đổi giữ bản cũ), 4 gói SLUT, 12 yêu cầu speech |
| [GAP_ANALYSIS.md](GAP_ANALYSIS.md) | Đối chiếu báo cáo ↔ code ↔ đề xuất ban đầu; mâu thuẫn giữa các báo cáo |

## 2. Sản phẩm — What we build

| Tài liệu | Nội dung |
|---|---|
| [PRD.md](PRD.md) | Phạm vi tính năng, trạng thái, FR/NFR, ngoài phạm vi |
| [USER_STORIES.md](USER_STORIES.md) | Story `US-R*` (doanh thu) và `US-S*` (speech), AC Given–When–Then |
| [DATA_DICTIONARY.md](DATA_DICTIONARY.md) | 2 file Export (OH, Report) và cột cần lọc, số nhập riêng, trường chuẩn hoá, mức nhạy cảm |
| [BREAST_SERVICES.md](BREAST_SERVICES.md) | Danh mục 127 dịch vụ liên quan đến vú lọc từ bảng giá công khai, kèm CSV: chỉ để tham khảo; danh mục khoa tính là bảng dịch vụ trong File mẫu (03/12). Bản repo bỏ mã dịch vụ; bản đủ mã lưu ngoài repo |
| [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md) | Bộ dữ liệu giả cho speech: mẫu Kỹ thuật – Mô tả – Kết luận, slot, người thân thu âm, chia tập, đánh giá |

## 3. Kiểm chứng & quyết định

| Tài liệu | Nội dung |
|---|---|
| [KPI_ROI.md](KPI_ROI.md) | Chỉ số, baseline, mục tiêu đề xuất, cách đo, ROI ước tính |
| [USER_TEST_PLAN.md](USER_TEST_PLAN.md) | Kế hoạch đo trước/sau với thư ký và bác sĩ, điều kiện dữ liệu |
| [RISK_ANALYSIS.md](RISK_ANALYSIS.md) | Ma trận rủi ro L×S, biện pháp, người phụ trách |
| [RULES_SIGNOFF.md](RULES_SIGNOFF.md) | Bảng tra từng quy tắc doanh thu (không cần ký, 03/12) |

## 4. Tra cứu

| Tài liệu | Nội dung |
|---|---|
| [GLOSSARY.md](GLOSSARY.md) | Thuật ngữ y khoa, hệ thống, nghiệp vụ và mã tài liệu; tách kiến thức chung với cách gọi nội bộ cần xác nhận |

## Ký hiệu nguồn

Các tài liệu trích nguồn theo mã dưới đây. File gốc **không** nằm trong repo; nhóm lưu trong thư mục nội bộ và nộp chương trình qua kênh được phép.

| Mã | Tài liệu gốc |
|---|---|
| BC 29/10 … BC 26/11 | Báo cáo ngày / báo cáo thu hoạch theo ngày quan sát (gồm BC 21/11 ngày cao điểm, BC 25/11 ngày thường, BC 26/11 chuỗi mốc thống nhất) |
| BC 18/11 | "Báo cáo 18/11/2026 – Cấu trúc kết quả siêu âm vú" (PM/BA): mẫu kết quả bình thường, 9 khung câu tổn thương, bảng kết luận ↔ BI-RADS, đề xuất sửa [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md) (chưa áp dụng, xem §9 của file đó) |
| T1, T2 | Báo cáo tuần 1 (S12) và tuần 2 (TC14) |
| T4 | Báo cáo tuần 4 (21/11–26/11) |
| SL 20/11 | Kết quả sàng lọc giữa kỳ đợt 1 (20/11) và nhận xét của mentor chương trình |
| ĐX 30/10 | "Nhóm A – Tự động hoá luồng khám & báo cáo doanh thu" (đề xuất 17 trang) |
| DN01–DN14 | Danh sách 14 điểm nghẽn (tài liệu tuần 1) |
| ĐXN 16/11 | Đơn xin xác nhận gửi Trưởng khoa; Trưởng khoa đã ký (bản scan trong thư mục hồ sơ Gate 1) |
| Check trùng 15/11 | Kết quả check trùng và trả lời bảo mật của chương trình |
| KB 27/10 | Kịch bản đào tạo 27/10 (lộ trình 6 tuần) |
| BYT 3128 | Quyết định 3128/QĐ-BYT ngày 17/7/2020: *Hướng dẫn chẩn đoán và điều trị ung thư vú*. Tài liệu chuyên môn công khai; chỉ dùng phần chẩn đoán (§3) và theo dõi (§5) làm căn cứ thuật ngữ, **không** dùng để chẩn đoán hay tính doanh thu |
| BYT SL 2025 | *Hướng dẫn Sàng lọc phát hiện sớm ung thư vú*, Bộ Y tế (Cục Bà mẹ và Trẻ em), ban hành kèm Quyết định của Bộ trưởng Bộ Y tế ngày 18/12/2025 (số quyết định ghi theo trang bìa). Tài liệu chuyên môn công khai; chỉ dùng làm căn cứ **thuật ngữ** (BI-RADS 0–6, mật độ A–D, tên tổn thương), **nội dung hỏi tiền sử** cho dữ liệu giả, và giải thích bối cảnh (X-quang từ 40 tuổi). **Không** dùng để gợi ý BI-RADS, đề nghị xử trí hay tính doanh thu |
| BSL | Khung bảng số liệu tuần của khoa (sheet mẫu). Repo chỉ ghi cấu trúc, không có số liệu |
| GB chuẩn | Khung mẫu PPT giao ban 22 slide của khoa. Repo chỉ ghi cấu trúc |
| CT-BS | Công thức tính do bác sĩ khoa cung cấp; **là chuẩn tính toán của dự án** (PM/BA xác nhận 03/12). Repo chỉ ghi công thức |
| TK 03/12 | Ghi chép của thư ký khoa về nội dung từng slide số liệu giao ban (03/12); không có số liệu |
| GATE1 17/11 | Báo cáo Gate 1 đã nộp |
| DM17 | Danh mục dự án AI của chương trình |
| KS 11/11 | Báo cáo khảo sát quy trình tiếp nhận và điều phối người bệnh, PO/Tech Lead |
| KQ 15/11 | Kết quả kiểm thử speech trên giọng máy, `ket-qua.csv` |
| KT 30/10 | Báo cáo kiểm tra kỹ thuật của code (repo cũ của nhóm) |
| PW 18/11 | So sánh PhoWhisper-base và PhoWhisper-small trên 9 đoạn giọng máy (tài liệu kỹ thuật ở repo cũ của nhóm) |
| BCKT 26/11 | Báo cáo kỹ thuật tuần 19–26/11 của PO/Tech Lead, bản build 26/11 ở repo cũ của nhóm (chưa đưa vào repo này) |
| MN 05/12 | Mã nguồn repo này tại commit `38357f6` (05/12), kèm tài liệu kỹ thuật trong `docs/` (vd. `docs/36-BANG-GIAO-BAN.md`); PM/BA đọc code và đối chiếu với GB chuẩn, BSL, TK 03/12 ngày 05/12. Chưa chạy lại bộ kiểm thử: máy đối chiếu thiếu thư viện cài đặt. Chế độ Cloud Voice (`cloudVoice.mjs`, thêm 30/11 ở commit `6f7e06e`) có trong bản này, bổ sung ở v1.6 |
| MN-S 05/12 | Nhánh `codex/speech-transcription-fixes-20261205` tại commit `e11af55` (05/12), **chưa merge vào `main`**: sửa hậu xử lý, mức cảnh báo, chia đoạn Local, kết thúc phiên Cloud Voice. PM/BA đọc diff ngày 05/12, chưa chạy lại kiểm thử |
| KQ 05/12 | Kết quả đo speech 05/12 trong `docs/33-PHOWHISPER.md` của nhánh MN-S 05/12: bộ ghi âm giả lập 104 file, 56 cặp ghép được với lời chuẩn. Audio, lời chuẩn và kết quả từng ca giữ ngoài Git |
| MN 28/11 | Mã nguồn repo cũ của nhóm tại commit `9f11af1` (28/11), kèm tài liệu kỹ thuật trong đó; PM/BA đọc code, thử hậu xử lý speech và chạy lại kiểm thử trên máy nhóm ngày 28/11 |
| GĐ-xx | Giả định G1–G20 trong repo cũ của nhóm (30/10–03/11). Đã được thay bằng BUSINESS_RULES; chỉ dẫn lại khi còn câu hỏi mở |

## Quy ước

- Mỗi tài liệu mở đầu bằng dòng `Status · ngày · phạm vi`.
- Mỗi nhận định ghi rõ **Đã quan sát**, **Theo lời kể** hoặc **Cần xác minh**, như trong báo cáo gốc.
- Không ghi PID, tên khách, tên nhân viên y tế, giá thật hoặc số doanh thu thật. Vai trò thay cho tên người.
- Khi code đổi làm lệch tài liệu (quy tắc, trường dữ liệu, luồng), sửa tài liệu trong cùng commit.
