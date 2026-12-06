# Gap Analysis — Báo cáo, đề xuất và code giống/khác nhau ở đâu

> Status: v1.5 · 05/12/2026 · **v1.5:** thêm [§11](#11-đối-chiếu-speech-0512): chế độ Cloud Voice có trên `main` nhưng chưa có trong bộ BA (C6); C2, C5 và lỗi mới C7–C9 theo nhánh speech chưa merge (MN-S 05/12) · **v1.4:** đối chiếu code bản 05/12 trong repo này (`38357f6`, MN 05/12); thêm [§10](#10-đối-chiếu-code-0512) gồm chỗ code tính khác công thức bác sĩ (CT-BS) và chỗ màn hình 7 bảng giao ban khác mẫu giao ban 22 slide (GB chuẩn), kiểm lại bằng GB chuẩn, bảng số liệu tuần (BSL) và ghi chép thư ký (TK 03/12); cập nhật L2, L3, L5, T8 · Đối chiếu ba lớp: (1) quan sát trong báo cáo ngày, (2) đề xuất ĐX 30/10 và các báo cáo tuần, (3) mã nguồn. L1, L4, L6, L7, T1–T7, T9–T12 đọc trên bản 28/11 (`9f11af1`); bản 05/12 chưa đọc lại hết các điểm này. Quy tắc chi tiết: [BUSINESS_RULES.md](BUSINESS_RULES.md).

## 1. Tóm tắt

| Mức | Số điểm | Ý nghĩa |
|---|---:|---|
| Khớp | 10 | Code đã làm đúng điều báo cáo ghi nhận |
| Lệch | 6 | Code làm khác điều báo cáo ghi nhận; có thể ra số sai |
| Thiếu | 12 | Báo cáo đã ghi nhận nhu cầu, code chưa có |
| Vượt phạm vi | 6 | Code có, nhưng báo cáo gần đây đã thu hẹp, hoãn hoặc chưa ghi nhu cầu |
| Tài liệu ≠ code | 5 | Đọc code 28/11: code làm khác điều README, tài liệu kỹ thuật hoặc giao diện mô tả ([§9](#9-khác-biệt-giữa-tài-liệu-và-code-đọc-code-2811)) |
| Code ≠ CT-BS (05/12) | 7 | Chi tiết của L2: từng chỉ số code tính khác công thức bác sĩ ([§10.1](#101-code-tính-khác-công-thức-bác-sĩ-ct-bs)) |
| Màn hình ≠ mẫu (05/12) | 5 | Màn hình 7 bảng giao ban khác GB chuẩn; 3 điểm khác cả bản PPT 22 slide của chính code ([§10.2](#102-màn-hình-7-bảng-giao-ban-khác-mẫu)) |

Kết luận: phần **khung** (nhập, truy vết, chốt số, đối soát, xuất file) khớp tốt với nhu cầu. Phần **quy tắc** và **mẫu đầu ra** lệch nhiều nhất, vì quy tắc thật được ghi nhận dần từ 31/10 đến 16/11, sau khi code đã định hình.

Đọc lại code 28/11: phần thêm mới từ 19/11 chủ yếu là kiểm tra dữ liệu (định danh PID, đơn giá bất thường), doanh thu toàn khoa, sao lưu, bảo mật và hậu xử lý speech. Chưa có thay đổi nào cho các điểm Lệch và Thiếu.

Đọc code 05/12: bản PPT 22 slide đã theo GB chuẩn ở nhiều slide (slide 7 có ngày làm việc, slide 9 tự đếm 11 loại thủ thuật và tổng gồm PHCN, slide 10 theo bác sĩ CĐHA). Màn hình mới "7 bảng giao ban" lại khác mẫu ở một số bảng, nên cùng một kỳ có thể ra hai con số khác nhau giữa màn hình và slide ([§10.2](#102-màn-hình-7-bảng-giao-ban-khác-mẫu)). Cách tính tiền 5 nguồn vẫn chưa theo CT-BS ([§10.1](#101-code-tính-khác-công-thức-bác-sĩ-ct-bs)).

## 2. Khớp

| # | Nhu cầu (nguồn) | Code |
|---|---|---|
| K1 | Tách nhập liệu – danh mục – báo cáo (BC 30/10, T2) | Kho nguồn, cấu hình quy tắc/giá, báo cáo tách riêng |
| K2 | Mỗi dòng một lượt dịch vụ, truy ngược được (BC 30/10, 04/11) | Lưu dòng gốc, file/sheet nguồn, xem nguồn từng số |
| K3 | Chốt số trước khi lên slide; số không bị sửa sau khi chốt (BC 02/11, 03/11) | Snapshot, khoá phiên bản, lịch sử sửa có lý do |
| K4 | Bóc tách gói: SA trừ SLUT 1–2, XQ trừ SLUT 2, trừ SKTQ (BC 02/11) | Bóc tách SKTQ/SLUT 1/SLUT 2/CK lẻ có giá riêng |
| K5 | Phát hiện trùng, thiếu, dòng nghi ngờ (BC 03/11 tiểu phẫu 2 vs 1) | SHA-256 chống nhập trùng file; cách ly dòng nghi trùng/thiếu căn cứ |
| K6 | Quy tắc chưa rõ thì để đối soát, không tự đoán (T2, ĐXN 16/11) | `PENDING_RULES` liệt kê 6 nhóm quy tắc chờ khoa xác nhận |
| K7 | Một chiều Excel → PPT, cùng nguồn đã chốt (BC 02/11) | Xuất Excel và PPT từ cùng snapshot |
| K8 | Phân quyền, biết ai sửa gì (BC 31/10 mục 8) | Đăng nhập, vai trò admin/chỉ xem, nhật ký thao tác |
| K9 | Không chạm hệ thống, không gửi dữ liệu ra ngoài (KB 27/10, quy định chương trình) | Chạy local, không API AI bên ngoài |
| K10 | Speech: bác sĩ soát–sửa trước khi dùng (BC 12/11) | Trạng thái "Chờ bác sĩ kiểm tra"; giữ lời nhận dạng gốc |

## 3. Lệch — cần sửa trước khi đo thử

| # | Báo cáo ghi nhận | Code đang làm | Hệ quả | Ưu tiên |
|---|---|---|---|---|
| L1 | Phạm vi hiện hành: danh mục dịch vụ vú ([BREAST_SERVICES.md](BREAST_SERVICES.md), BR-02; mẹo chữ "vú" chỉ để gợi ý dòng mới), loại bác sĩ IVF (BR-03), nhuộm hoá mô theo khoa thực hiện (BR-04) | Theo cặp khoa chỉ định–thực hiện; chỉ tính khi khoa chỉ định là Nhóm A. 28/11 không đổi; khối doanh thu toàn khoa mới (PRD F16) cho xem riêng luồng "khoa khác chỉ định, Nhóm A thực hiện", nhưng luồng này vẫn không vào phạm vi Nhóm A | Bỏ sót ca khoa khác chỉ định dịch vụ vú; không áp được IVF | Cao |
| L2 | Doanh thu 5 nguồn và 22 chỉ số slide theo **công thức bác sĩ CT-01 – CT-22** ([BUSINESS_RULES.md §10](BUSINESS_RULES.md)): nội trú không trừ giường, SA Nhóm A trừ cả CK khác và upsale, bệnh lý = BR2–BR5 | Tổng theo "giá × số lượng đã cấu hình"; luồng nhập 5 nguồn tổng hợp; chỉ tiêu chia năm/52. **05/12:** gom 4 nguồn từ tiền từng dòng (Upsale nằm trong ngoại trú); không còn phép chia năm/52: màn hình 7 bảng nhập chỉ tiêu và doanh thu tham chiếu theo kỳ, PPT lấy chỉ tiêu theo năm đã nhập hoặc số đọc từ file. Từng chỉ số: [§10.1](#101-code-tính-khác-công-thức-bác-sĩ-ct-bs) | Số chưa tính từ dòng chi tiết theo CT-BS | Cao |
| L3 | 4 gói SLUT 1–4; SLUT 3–4 có MRI (BC 30/10) | Chỉ có SKTQ, SLUT 1, SLUT 2, "gói khác". **05/12:** bảng tra giá đã có tên SLUT 3, SLUT 4; chưa đọc lại phần trừ gói nên chưa đổi mức | SLUT 3–4 và MRI trong gói bị tính như lẻ | Trung bình |
| L4 | Nội trú tính tuần ra viện; khách còn nằm chuyển tuần sau (BC 02/11, 03/11) | Lọc theo ngày hoàn thành | Có thể lệch kỳ, đúng loại lỗi bị hỏi ở giao ban 03/11 | Trung bình |
| L5 | Mẫu giao ban chuẩn **22 slide**: 10 slide số liệu + 12 slide nhập tay ([DATA_DICTIONARY.md §1.2](DATA_DICTIONARY.md)). BC 02/11 trước đây ghi ~9 slide số liệu | 22 slide nhưng thứ tự và nội dung khác mẫu (vd. slide 3 là cơ cấu theo dịch vụ, mẫu là 5 nguồn). **05/12:** slide 4, 6, 7, 9, 10 đã theo cột của mẫu. Còn lệch: slide 3 vẫn là cơ cấu theo dịch vụ; số slide ghi trên tiêu đề lệch mẫu một số từ slide Cận lâm sàng (ghi 9, mẫu 8) đến slide Trực nội trú (ghi 12, mẫu 11); bảng Cận lâm sàng thiếu cột "Khác" | Thư ký vẫn phải sửa slide; chưa giảm được 167 phút | Cao |
| L6 | SA lấy OH làm gốc; file Export OH có sẵn một cột 4 nhóm: tổng, SKTQ, OPD + IPD, pack OPD (BC 16/11) | Chưa đọc cột nhóm khách này | Không dùng được file đầu vào ổn định nhất | Trung bình |
| L7 | Excel tuần theo khung "File mẫu" 15 khối | Workbook riêng của công cụ | Thư ký vẫn phải chép số sang file khoa | Cao |

## 4. Thiếu

| # | Nhu cầu | Nguồn |
|---|---|---|
| T1 | Dòng "ca chuyển kỳ" nội trú + danh sách nhắc tuần sau | BC 03/11 |
| T2 | Ô "ghi chú biến động" trên slide khi số tăng/giảm rõ | BC 03/11 |
| T3 | Ghi đơn vị đếm (chỉ định / ca / lượt / khách) trên mỗi bảng và slide | BC 02/11, 03/11 |
| T4 | Bảng đối chiếu nguồn mỗi tuần: Report \| OH \| Máy \| Chênh lệch \| Lý do | BC 02/11 |
| T5 | Bảng "Ca ngoại lệ" (bác sĩ khoa khác, VIP, đã giải trình) | BC 02/11 |
| T6 | Sheet "số nhận từ bên ngoài" (SKTQ, upsale) có ngày nhận, người gửi, đối chiếu OH | BC 16/11 |
| T7 | Danh mục ghép mã → nhóm cho slide 5 (BSLS) và slide 8 (phẫu thuật–can thiệp) | BC 02/11 |
| T8 | Tính tái khám (≥ 2 lượt), bước tốn 13–23 phút. 05/12: code đếm dòng dịch vụ "tái khám" hoặc lấy bảng bác sĩ có sẵn trong file; vẫn chưa xác định ≥ 2 lượt trong tuần (D5) | BC 02/11, 16/11 |
| T9 | Trạng thái "đã nộp" của từng bên (bác sĩ nhập chỉ định khác, lượt khám, sự cố) | BC 02/11, 16/11 |
| T10 | Speech: cảnh báo khi kết luận thiếu "vú phải/vú trái/hai bên"; xử lý thứ tự trái/phải | BC 04/11, 05/11 |
| T11 | Speech: khung theo câu mẫu và thứ tự trường mô tả tổn thương | BC 04/11 |
| T12 | Speech: song ngữ (bảng thuật ngữ Việt–Anh do bác sĩ duyệt, gợi ý cặp câu) | BC 11/11, 12/11 |

## 5. Vượt phạm vi hiện tại

| # | Code có | Báo cáo nói | Đề xuất |
|---|---|---|---|
| V1 | Hành trình người bệnh liên khoa, luồng phòng (`journeys/`, `patients/`) | BC 05/11: dự án đã thu hẹp vào chuẩn hoá Excel tuần và slide giao ban; luồng tiếp đón/khám ngoài phạm vi (BC 03/11, 04/11) | Ẩn khỏi bản demo, ghi là hướng sau |
| V2 | Speech hoàn chỉnh (thu, chép, lưu, kết quả) | BC 10/11, 16/11 ghi speech "chưa ưu tiên"; nay nhóm đã chốt làm tiếp (check trùng: trùng một phần, được tiếp tục) | Không còn vượt phạm vi; bổ sung bộ dữ liệu giả: [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md) |
| V3 | Trang thu mẫu giọng (`speech-training`) | Ghi âm bác sĩ/người bệnh cần đồng ý (quy định chương trình) | Dùng để người thân đọc mẫu giả, có giấy đồng ý; đổi mã người đọc `BS01` → `NT01` |
| V5 | Hàm nhận diện 7 nhóm dịch vụ từ lời đọc (từ khoá); README của code mô tả là "tự động nhận diện" | Báo cáo chưa ghi nhu cầu này; hàm chưa gắn vào giao diện hay tính doanh thu (MN 28/11) | Không trình bày như tính năng đã có |
| V6 | Script tinh chỉnh PhoWhisper (LoRA) và hướng dẫn thu 200–500 câu giọng bác sĩ tại phòng khám (tài liệu kỹ thuật 25/11) | Ràng buộc hiện tại: chỉ người thân đọc văn bản giả lập; ghi âm thật cần đồng ý và chỉ cấp ở gate cuối ([PROJECT_BRIEF.md §4](PROJECT_BRIEF.md) mục 5) | Ghi nhận khác biệt với ràng buộc; nhóm thống nhất trước khi thu ([RISK_ANALYSIS.md R19](RISK_ANALYSIS.md)) |
| V4 | Web app nhiều cổng, Node + Python | Báo cáo 02/11, 16/11 đề xuất nhiều việc làm ngay trong Excel (Paste Link, SUMIFS, Freeze Panes, bảng nhật ký upsale) | Tách hai lớp đề xuất: "làm ngay trong Excel" và "công cụ của nhóm" |

## 6. Đề xuất ban đầu ĐX 30/10 so với hiện tại

| Hạng mục ĐX 30/10 | Hiện tại | Ghi chú |
|---|---|---|
| Web demo deploy online, Next.js/FastAPI/PostgreSQL | Local, React + Node/SQLite + Python | Đổi để không cần hạ tầng ngoài và không gửi dữ liệu |
| AI agent LangGraph, multi-agent, RAG, Langfuse | Không có LLM; phân loại Naive Bayes theo cặp khoa | ĐX 30/10 §13 tự đối chiếu với "8 tiêu chí chấm" (agent, multi-agent, RAG, phân tích kinh doanh, hạ tầng, an toàn, đánh giá, trình bày); chưa thấy văn bản gốc của chương trình. Cần hỏi mentor tiêu chí chấm hiện hành |
| HIS mô phỏng FHIR | Không | — |
| App theo dõi trạng thái khám (N1) | Có một phần (luồng phòng) | Đã ra ngoài phạm vi (V1) |
| Khuyến nghị Excel cho khoa (B1–B7) | Báo cáo ngày tiếp tục đề xuất | Chưa thành một tài liệu bàn giao cho khoa |

## 7. Mâu thuẫn giữa các báo cáo

| # | Nội dung | Báo cáo A | Báo cáo B | Cách xử lý |
|---|---|---|---|---|
| M1 | Phạm vi doanh thu | Service line / bác sĩ Nhóm A (31/10) | Dịch vụ vú tính cho Nhóm A dù khoa nào chỉ định; thư ký nhận ra bằng mẹo chữ "vú" (02/11) | **Đã xử lý:** dùng bản 02/11; phạm vi theo danh mục dịch vụ ([BREAST_SERVICES.md](BREAST_SERVICES.md)), chờ khoa duyệt |
| M2 | Tổng doanh thu | Ngoại trú + nội trú (02/11) | 4 phần gồm SKTQ, upsale (16/11) | **Đã xử lý:** dùng bản 16/11; còn xác minh upsale |
| M3 | SA 2 bên lẻ | Trừ gói và SKTQ (02/11) | Trừ thêm chuyên khoa khác (16/11) | **Đã xử lý:** dùng bản 16/11 |
| M4 | Thời gian báo cáo | ~290 phút (T2) | Kéo dài 2 ngày, gồm cuối tuần (16/11) | Đo lại bằng nhật ký thời gian liên tục |
| M5 | Tầng của phòng siêu âm 04/11 | Tiêu đề "Nhóm A" | Thân bài "khu B, cần xác minh" | Sửa báo cáo gốc |
| M6 | Số đo speech | Đoạn đọc–ghi (09/11, 10/11) | Cả lượt (04/11), khám xong → in (11/11) | Thống nhất mốc đo |
| M7 | Kết quả check trùng | Đánh giá theo dự án gộp; phần trùng là speech | Đề tài doanh thu cũng mang nhãn trùng | **Đã xử lý:** đúng theo dự án gộp. Khi trình bày, tách rõ hai module và giá trị riêng |
| M8 | Trạng thái prototype | "Chưa làm bản thử" (T2, 12/11) | Code dashboard có từ 11/11; `prototype-local-v8` ghi model 31/10 | Trình bày trung thực mốc thời gian với mentor |
| M9 | Nội dung báo cáo 07/11 | Tiêu đề "Nghiệm thu giao ban" | Thân bài là quan sát phòng siêu âm, ghi "hôm nay không quan sát giao ban" | Sửa tiêu đề báo cáo gốc |

## 8. Thứ tự sửa đề xuất

0. §10.2 (05/12): đưa màn hình 7 bảng về khớp GB chuẩn và khớp bản PPT của chính code. Việc nhỏ, làm trước để màn hình và slide không ra hai số khác nhau.
1. L1 + L2 + L6: phạm vi BR-02/03/04, tổng 5 nguồn theo CT-BS, đọc cột nhóm khách trong Export OH (quy tắc hiện hành đã đủ để sửa).
2. L5 + L7 + T7: PPT đúng 22 slide GB chuẩn và Excel đúng khung "File mẫu" → mục tiêu trực tiếp giảm 167 phút.
3. L3 thêm SLUT 3–4; T6 số nhận từ bên ngoài.
4. T1–T3 chuyển kỳ, ghi chú biến động, đơn vị đếm → 3 điểm bị hỏi ở giao ban 03/11.
5. Speech: bộ dữ liệu giả ([SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md)), rồi T10 cảnh báo bên vú, T11 khung Kỹ thuật – Mô tả – Kết luận.

## 9. Khác biệt giữa tài liệu và code (đọc code 28/11)

PM/BA đọc code bản `9f11af1` và thử trực tiếp một số hàm ngày 28/11 (MN 28/11). Bảng chỉ ghi chỗ mô tả và code khác nhau; việc có sửa hay không do Tech Lead quyết định.

| # | Điểm | Tài liệu / giao diện ghi | Code thực tế (28/11) | Hệ quả có thể xảy ra |
|---|---|---|---|---|
| C1 | Ngưỡng tin cậy 75% của AI phân loại doanh thu | BCKT 26/11, tài liệu kỹ thuật: dòng có điểm tin cậy < 75% tự gắn cờ cần kiểm tra | Cờ < 75% chỉ áp cho dòng có nguồn "AI gợi ý"; dòng loại này luôn chưa có nhãn nên đã nằm trong hàng chờ | Ngưỡng 75% không gắn cờ thêm dòng nào |
| C2 | Hậu xử lý speech | README: chỉ sửa lỗi chép rõ ràng, không tự sửa nội dung lâm sàng | "à không", "ừm", "nhé"… bị loại như từ đệm (có ghi log). Thử 28/11: "kích thước 12 à không 13 mm" → "kích thước 12 13 mm" | Mất dấu hiệu bác sĩ tự sửa số; người soát thấy hai số liền nhau |
| C3 | Sao lưu một tệp (26/11) | Giao diện: sao lưu và khôi phục toàn bộ kho | Tệp JSON chứa toàn bộ kho: dòng nguồn, PID, họ tên, ngày sinh, ghi chú; không mã hoá | Lộ dữ liệu nếu tệp lưu hoặc gửi sai chỗ khi đã dùng dữ liệu thật ([RISK_ANALYSIS.md R20](RISK_ANALYSIS.md)) |
| C4 | Số kiểm thử và mô tả trong README, tài liệu kỹ thuật | 286 test Node / 99 test Python; "≥ 99,99%"; WER ~5–6% sau tinh chỉnh; "tự động nhận diện 7 nhóm dịch vụ" | Chạy lại 28/11: 283 / 91 test đạt; chưa có số đo cho "≥ 99,99%" và WER sau tinh chỉnh; hàm nhận diện 7 nhóm chưa gắn vào giao diện (V5) | Bị dẫn lại như kết quả khi nộp ([RISK_ANALYSIS.md R21](RISK_ANALYSIS.md)). Hồ sơ BA chỉ dẫn số ở [PRD.md §2.3](PRD.md) |
| C5 | "Độ tin cậy %" trên màn hình speech | Giao diện: "Độ tin cậy" | Ước tính từ chỉ số nội bộ của mô hình; khi hậu xử lý có sửa thì lấy 96% trừ 5–6% mỗi chỗ sửa (thấp nhất 60%) | Người dùng có thể đọc là xác suất bản chép đúng |

## 10. Đối chiếu code 05/12

PM/BA đọc code bản `38357f6` (05/12, MN 05/12) và đối chiếu với ba nguồn của khoa: mẫu giao ban 22 slide (GB chuẩn), bảng số liệu tuần (BSL) và ghi chép thư ký (TK 03/12). Theo [BUSINESS_RULES.md](BUSINESS_RULES.md), công thức bác sĩ (CT-BS) là chuẩn tính toán. Vì vậy các điểm dưới đây đều là **code cần sửa**, trừ khi khoa đưa quy tắc mới.

### 10.1. Code tính khác công thức bác sĩ (CT-BS)

| # | Chỉ số | CT-BS | Code 05/12 | Hệ quả |
|---|---|---|---|---|
| D1 | Cơ cấu doanh thu (slide 2–3) | 5 nguồn; Upsale là nguồn riêng; % so với TB tuần 6 tháng tính cho tổng **và từng nguồn** (CT-07, CT-09) | 4 nguồn, Upsale nằm trong ngoại trú. % so với TB chỉ tính trên tổng. Slide 3 của PPT là cơ cấu theo dịch vụ | Không ra được slide 3 theo mẫu; không xem riêng được Upsale |
| D2 | Nội trú | Σ theo lượt [Tổng − (Dược + Vật tư)], không trừ giường (CT-03) | Cộng nguyên tiền các dòng nội trú, chưa trừ chi phí (code tự ghi chú điều này). Slide 2 của PPT lại ghi "sau trừ Dược & VTTH" | Nội trú cao hơn số khoa tính; nhãn trên slide sai |
| D3 | SKTQ | Số ca SA, XQ 2D, XQ 3D × đơn giá SKTQ (CT-04). Chỉ định lẻ của khách SKTQ thuộc CK khác (BR-20) | Cộng tiền mọi dòng có khoa chỉ định là SKTQ, kể cả chỉ định lẻ | SKTQ cao hơn, CK khác thấp hơn số khoa tính |
| D4 | CK khác | Bảng riêng: XQ 3D, XQ 2D, Siêu âm, MRI, MRI sàng lọc, Khác × số lượng × giá (CT-06) | Mọi dòng có khoa chỉ định khác Nhóm A, không giới hạn dịch vụ | Lệch so với bảng CK khác của khoa |
| D5 | Tái khám | ≥ 2 lượt khám trong tuần, tại Nhóm A, đếm theo bác sĩ (BR-07, CT-18) | Đếm dòng dịch vụ có tên "tái khám", hoặc lấy số trong bảng bác sĩ của file | Chưa thay được bước tra tái khám 13–23 phút (T8) |
| D6 | Bệnh lý, BR4, BR5 (slide 4–5) | Bệnh lý = BR2 + BR3 + BR4 + BR5, BR4 gồm 4A, 4B, 4C (CT-12, CT-13) | Không tự tính bệnh lý: lấy số ghi trong file hoặc nhập tay. BR4, BR5 chỉ tự đếm khi **mọi** dòng siêu âm có BI-RADS là số nguyên; gặp một dòng 4A/4B/4C là bỏ tự đếm cả kỳ. BR5 đếm đúng mức 5 | Kỳ nào có ca 4A/4B/4C thì phải nhập tay |
| D7 | X-quang ≥ 40 tuổi (slide 4) | Đếm **dòng** X-quang 2D/3D có tuổi từ 40 đến dưới 120; tuổi = năm hiện tại − năm sinh (CT-14) | Đếm **khách** (mỗi người một lần), tuổi **> 40** nên không tính người đúng 40 tuổi, tuổi tính theo ngày sinh tại ngày hoàn thành | Số thấp hơn số khoa tính. Ghi chú: GB chuẩn in chữ "> 40 tuổi", BSL ghi "≥ 40t"; CT-BS theo ≥ 40 |

### 10.2. Màn hình 7 bảng giao ban khác mẫu

Màn hình mới (Tổng quan, Chi tiết số liệu) có 7 bảng tương ứng 7 phần thư ký ghi ngày 03/12. Tài liệu kỹ thuật của code ([docs/36-BANG-GIAO-BAN.md](../docs/36-BANG-GIAO-BAN.md)) ghi E1–E3 là "theo yêu cầu người dùng" để làm gọn giao diện. Cả GB chuẩn, BSL và TK 03/12 đều không có yêu cầu này, nên coi đây là lựa chọn của code và sửa về đúng mẫu.

| # | Bảng trên màn hình | Mẫu của khoa | Màn hình 05/12 | PPT 22 slide của code |
|---|---|---|---|---|
| E1 | Bảng 4 · Lượt khám (slide 7) | Bác sĩ LS × **Ngày làm việc** · Lượt khám · Tái khám; tỷ lệ tái khám (GB chuẩn slide 7; TK 03/12 phần 4) | Bỏ cột ngày làm việc, không có tỷ lệ | Có ngày làm việc (nhập tay), có tỷ lệ: **khớp** |
| E2 | Bảng 6 · Phẫu thuật can thiệp (slide 9) | Tổng = cộng 11 cột, **gồm PHCN** (ô Tổng cộng của BSL; CT-20) | PHCN để riêng, không cộng vào tổng | Tổng gồm PHCN: **khớp**. Cùng một kỳ, màn hình và slide ra hai tổng khác nhau |
| E3 | Bảng 7 · Công việc BS CĐHA (slide 10) | Bác sĩ CĐHA × Siêu âm · X-quang · MRI · Can thiệp (GB chuẩn slide 10; TK 03/12 phần 7) | Liệt kê theo dịch vụ (mã, tên, số lượng, tiền), không chia bác sĩ | Theo bác sĩ CĐHA: **khớp** |
| E4 | Bảng 5 · Cận lâm sàng (slide 8) | 3 nguồn × 11 cột kỹ thuật + cột **Khác** (GB chuẩn slide 8) | Không có cột Khác; thêm cột Tổng | Cũng thiếu cột Khác |
| E5 | Bảng 3 · Bác sĩ lâm sàng (slide 6) | Có dòng CK khác (nhập tay) và dòng Tổng (CT-17) | Không có dòng CK khác, không có dòng Tổng | Có dòng Tổng; chưa có dòng CK khác |

Điểm khớp mới so với 28/11: slide 9 của PPT tự đếm 11 loại thủ thuật từ dòng dịch vụ. Đây đúng là điểm đau thư ký ghi ngày 03/12: bác sĩ tự đếm, thư ký điền tay (BR-25, US-R8 AC5). Màn hình 7 bảng nhập chỉ tiêu theo kỳ, đúng hướng BR-21.

## 11. Đối chiếu speech 05/12

PM/BA đọc phần speech trên `main` (`4f0104a`; code giống `38357f6`) và diff của nhánh speech chưa merge (MN-S 05/12). Cột "Nhánh speech" chỉ có hiệu lực khi nhánh được merge. Chưa chạy lại kiểm thử.

| # | Điểm | BA / ràng buộc | Code `main` | Nhánh speech (chưa merge) | Hệ quả, việc cần làm |
|---|---|---|---|---|---|
| C6 | Chế độ Cloud Voice | Chạy local, không gửi dữ liệu ra dịch vụ bên ngoài ([PROJECT_BRIEF.md §3](PROJECT_BRIEF.md), K9; ĐXN 16/11) | Có từ 30/11 (`6f7e06e`). Khi trình duyệt có API nhận dạng giọng nói, màn hình **mặc định chọn Cloud Voice** và ghi "Khuyên dùng cho máy văn phòng BV". Âm thanh do trình duyệt gửi tới dịch vụ nhận dạng của nhà cung cấp trình duyệt. Code chỉ chặn trường định danh (PID, họ tên, mã lượt) trong dữ liệu gửi kèm; không lọc được định danh hay nội dung lâm sàng **được đọc ra trong âm thanh**. README và ARCHITECTURE của code ghi chính sách dùng cần BA/bảo mật xác nhận | Không đổi; tài liệu của nhánh ghi giữ nguyên mặc định | Khi dùng mặc định, lời đọc kết quả siêu âm rời khỏi máy. Nhóm và mentor cần quyết định có cho dùng không ([PROJECT_BRIEF.md §5](PROJECT_BRIEF.md) mục 8). Trong lúc chờ, đề xuất mặc định Local và chỉ thử Cloud với lời đọc giả lập ([RISK_ANALYSIS.md R22](RISK_ANALYSIS.md)) |
| C2 | Hậu xử lý xoá "à không" | Như §9 | Như §9 | **Đã sửa:** giữ nguyên "à không", "ờ không" và gắn cờ "Có lời đính chính trong đoạn đọc; giữ nguyên và soát lại trước khi lưu" | Hết lỗi mất dấu bác sĩ tự sửa số sau khi merge. Vẫn chưa có cảnh báo bên vú, số đo không đơn vị, phủ định (US-S2) |
| C5 | Mức tin cậy | Như §9 | Như §9. Khi hậu xử lý có cờ, đoạn bị báo mức "caution" kể cả khi tín hiệu nhận dạng kém | Công thức không đổi. Tín hiệu nhận dạng kém luôn báo mức thấp; cờ hậu xử lý chỉ nối thêm vào lý do. Tài liệu của nhánh ghi rõ đây là chỉ báo theo quy tắc, chưa hiệu chuẩn, không phải tỷ lệ chép đúng | Khớp cách BA mô tả ([GLOSSARY.md](GLOSSARY.md)). Giao diện vẫn ghi "Độ tin cậy" |
| C7 | Bấm Dừng ở chế độ Cloud (FR-12, US-S1 AC2) | Ca chưa cho hoàn thành đến khi chép xong đoạn cuối | Chế độ Local có kiểm tra. Chế độ Cloud luôn báo "không còn việc", nên có thể rời ca hoặc lưu trước khi nhận câu cuối | **Đã sửa:** Cloud báo còn việc đến khi nhận xong câu cuối; sự kiện đến muộn của phiên cũ không làm hỏng phiên mới | Cột Code của US-S1 chỉ đúng với Local cho tới khi merge |
| C8 | Chuẩn hoá số và đơn vị (S8) | Chỉ sửa lỗi chép rõ ràng | "centilít" bị đổi thành `ml` (sai đơn vị). Số đọc ghép bị đổi một phần: "mười hai mm" → "mười 2 mm" | **Đã sửa:** "centilít" → `cl`; cụm số ghép, số thập phân giữ nguyên chữ; chỉ số đơn mới đổi sang chữ số | Hai lỗi này §9 chưa ghi |
| C9 | Chia đoạn khi chạy Local (S1) | — | Chốt đoạn khi ngắt 0,45 giây hoặc đủ 8 giây | Ngắt 0,9 giây hoặc đủ 24 giây, để giữ thêm ngữ cảnh; chữ xem trước vẫn hiện từ 1,2 giây | NFR-06 (chữ đầu ≤ 3 giây) chưa đo lại |

Kết quả đo speech 05/12: [PRD.md §2.3](PRD.md), [KPI_ROI.md S3](KPI_ROI.md).
