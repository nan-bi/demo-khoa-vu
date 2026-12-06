# Product Requirements Document — TC-14

> Status: v1.6 · 05/12/2026 · **v1.6:** phần speech: S1 ghi chế độ Cloud Voice (mặc định khi trình duyệt hỗ trợ, GAP C6) và kết quả đo 05/12 (§2.3, KQ 05/12); S4, S8 theo nhánh speech chưa merge (MN-S 05/12) · **v1.5:** đối chiếu code bản 05/12 (`38357f6`, MN 05/12): thêm F20–F23 (7 bảng giao ban trên màn hình, bổ sung dịch vụ trong tuần, sản lượng theo tuần, đọc chỉ số giao ban từ file tuần); cập nhật F5, F7, F8, F11, F16 · Chuẩn tính toán = công thức bác sĩ (CT-BS, [BUSINESS_RULES.md §10](BUSINESS_RULES.md)); đầu ra theo bảng số liệu tuần và mẫu giao ban 22 slide ([DATA_DICTIONARY.md §1.1–§1.2](DATA_DICTIONARY.md)) · Đối chiếu code bản 28/11 (`9f11af1`, MN 28/11): PM/BA đọc code và chạy lại kiểm thử. Logic phạm vi và bóc tách gói không đổi so với `a03239e`. Bối cảnh: [PROJECT_BRIEF.md](PROJECT_BRIEF.md). Quy tắc: [BUSINESS_RULES.md](BUSINESS_RULES.md). Story + AC: [USER_STORIES.md](USER_STORIES.md). Chênh lệch: [GAP_ANALYSIS.md](GAP_ANALYSIS.md).

## 1. Mục tiêu sản phẩm

| Mục tiêu | Chỉ số (chi tiết [KPI_ROI.md](KPI_ROI.md)) |
|---|---|
| G1. Giảm thời gian làm báo cáo doanh thu tuần | Phút/tuần, baseline ~290 |
| G2. Giảm chỗ số liệu bị hỏi lại ở giao ban | Số chỗ/buổi, baseline 3 |
| G3. Giảm thời gian đọc–ghi kết quả siêu âm | Phút/ca khu A, baseline ~10,5 (đo thực địa 09/11, 10 ca). Kết quả thử trên bộ dữ liệu giả chỉ là chỉ báo, không so trực tiếp với baseline |
| G4. Không phát sinh sai sót mới | Lỗi bên vú = 0; số đã chốt không bị sửa ngoài luồng |

## 2. Phạm vi tính năng

Trạng thái: **Có** = chạy đầu cuối trên UI với dữ liệu giả lập · **Một phần** = chạy nhưng thiếu điều nêu ở ghi chú · **Chưa** = chưa có.

### 2.1. Báo cáo doanh thu

| # | Tính năng | Mô tả | Trạng thái | Ghi chú |
|---|---|---|---|---|
| F1 | Nhập file/thư mục | Excel/CSV nhiều sheet, xem trước, xác nhận; chống nhập trùng bằng SHA-256; với Export OH và Export Report chỉ lọc các cột cần | Có | Chưa đọc cột nhóm khách 4 giá trị của Export OH (GAP L6) |
| F2 | Kho nguồn, truy vết | Giữ dòng gốc, file/sheet; sửa có lý do và lịch sử | Có | Bản 28/11 cho sửa thêm họ tên, ngày sinh, tuổi kèm lý do; PID, mã lượt, nguồn gốc giữ cố định (MN 28/11) |
| F3 | Phân loại phạm vi Nhóm A | Phân loại từng dòng theo quy tắc; dòng chưa rõ vào đối soát | Một phần | Theo cặp khoa, lệch BR-02–BR-04 (GAP L1); bản 28/11 vẫn chỉ tính khi khoa chỉ định là Nhóm A |
| F4 | Bóc tách gói | SKTQ, SLUT 1–4, CK/lẻ, giá riêng từng thành phần | Một phần | Chưa có SLUT 3–4 và MRI (GAP L3) |
| F5 | Tổng doanh thu 5 nguồn | Ngoại trú, nội trú, CK khác, SKTQ, upsale theo CT-01 – CT-09; % so với chỉ tiêu tuần và TB tuần 6 tháng đầu năm | Một phần | Code có luồng nhập 5 nguồn tổng hợp; chỉ tiêu đang chia năm/52, khoa nhập theo tuần (BR-21); GAP L2. 05/12: gom 4 nguồn từ tiền từng dòng, Upsale nằm trong ngoại trú; nội trú chưa trừ Dược + Vật tư; SKTQ, CK khác chưa theo CT-BS; không còn chia năm/52 (GAP §10.1) |
| F6 | Nội trú và chuyển kỳ | Tổng − (Dược + Vật tư), không trừ giường (CT-03); tính tuần ra viện; danh sách chuyển kỳ | Chưa | |
| F7 | Tái khám | Xác định ≥ 2 lượt, áp giá tái khám | Chưa | GAP T8. 05/12: đếm dòng dịch vụ "tái khám" hoặc lấy bảng bác sĩ trong file, chưa theo ≥ 2 lượt (GAP D5) |
| F8 | Chốt snapshot | Chốt kỳ, khoá số, mở kỳ mới | Có | Chưa chốt theo ngày. Bản 26/11 thêm sao lưu và khôi phục toàn bộ kho bằng một tệp; tệp chứa cả dữ liệu định danh, không mã hoá ([RISK_ANALYSIS.md R20](RISK_ANALYSIS.md)). Bản 05/12 thêm **Mở lại nhập liệu**: người có quyền nhập lưu báo cáo hiện tại vào lịch sử rồi mở lại vùng làm việc để sửa; không cho sửa nguồn trong cùng thao tác (MN 05/12) |
| F9 | Đối soát nguồn | Bảng Report \| OH \| Máy \| Lý do; ca ngoại lệ; số nhận từ bên ngoài | Một phần | Có hàng chờ đối soát; thiếu bảng 3 nguồn (GAP T4–T6). Bản 28/11 thêm kiểm tra tiền: so giá × lượng với số sau giảm của nguồn theo từng mã và nhóm giá; đánh dấu đơn giá khác thường (IQR, từ 8 dòng). Thiếu giá thì báo chưa đủ căn cứ, không coi là 0, không tự sửa (MN 28/11) |
| F10 | Xuất Excel theo mẫu | Sheet tuần đúng khung "File mẫu": khối K1–K15 theo thứ tự, cùng tên cột; khối nhập tay để trống | Một phần | Code xuất workbook riêng, chưa theo khung K1–K15 (GAP L7). Bản chốt mới có thêm 4 sheet doanh thu toàn khoa (F16) |
| F11 | Xuất PPT giao ban | PPT 22 slide theo GB chuẩn; slide 1–10 điền số theo CT-BS; slide 11–22 giữ khung để khoa nhập tay | Một phần | Code đã dựng 22 slide nhưng thứ tự và nội dung khác mẫu (GAP L5). 05/12: slide 4, 6, 7, 9, 10 đã theo cột của mẫu; slide 9 tự đếm 11 loại thủ thuật. Còn lệch slide 3, số slide trên tiêu đề, cột Khác của slide 8 |
| F12 | Ghi đơn vị đếm, ghi chú biến động | Mỗi bảng/slide ghi chỉ định/ca/lượt/khách; ô lý do biến động | Chưa | GAP T2, T3 |
| F13 | Danh mục ghép mã → nhóm | Cho slide BSLS và phẫu thuật–can thiệp | Chưa | GAP T7 |
| F14 | Đăng nhập, phân quyền | Admin, chỉ xem; quyền kiểm ở backend | Có | |
| F15 | AI gợi ý phân loại | Naive Bayes local học từ cặp khoa đã xác nhận | Có | Không tự tính tiền. Có cột so sánh gợi ý AI với nguồn (BCKT 26/11). Đọc code 28/11: cờ "tin cậy < 75%" chỉ áp lên dòng do AI gợi ý, mà các dòng này vốn đã vào hàng chờ xác nhận, nên ngưỡng 75% **không gắn cờ thêm dòng nào** (GAP C1) |
| F16 | Doanh thu toàn khoa | Tổng mọi dịch vụ hoàn thành trong kỳ của mọi khoa; xem theo khoa chỉ định, khoa thực hiện, 4 luồng (Nhóm A tại Nhóm A, Nhóm A chỉ định ra ngoài, khoa khác chuyển về Nhóm A, hoàn toàn của khoa khác) và nhóm giá | Có | Mới (MN 28/11). Khối riêng, có nhãn phạm vi; **không** thay phạm vi Nhóm A ở F3. Báo cáo quan sát chưa ghi nhu cầu này. Ca "khoa khác chỉ định, Nhóm A thực hiện" nay xem được riêng, giúp đối chiếu GAP L1. 05/12: màn hình chỉ còn 2 bảng (theo khoa thực hiện, theo dịch vụ), bỏ lọc khoa, ô tìm và nút xuất ở khối này; các góc nhìn khác vẫn có trong bản chốt và sheet xuất |
| F17 | Định danh người bệnh | Cảnh báo PID có tên/ngày sinh khác nhau hoặc tuổi không khớp ngày sinh; ghi chú "đã xem xét" | Có | Mới (MN 28/11). Không gộp ca chỉ vì trùng PID; ghi chú không tự gộp hay xoá dòng. Khoa chưa xác nhận cách xử lý ([BUSINESS_RULES.md §9](BUSINESS_RULES.md)) |
| F19 | Tính theo công thức bác sĩ | Mọi chỉ số slide 1–10 tính đúng CT-01 – CT-22; có bộ kiểm thử so kết quả trên dữ liệu giả lập cùng cấu trúc | Chưa | Chuẩn tính toán từ 03/12 |
| F18 | Gợi ý nhóm cho mã dịch vụ mới | Naive Bayes học từ tên dịch vụ trong danh mục đã xác nhận, gợi ý nhóm báo cáo và phép tính cho mã chưa có | Có | Mới (MN 28/11). Chỉ có hiệu lực sau khi người dùng lưu kèm căn cứ; tên mâu thuẫn hoặc chưa biết thì không gợi ý |
| F20 | Bảy bảng giao ban trên màn hình | Tổng quan và Chi tiết số liệu có 7 bảng theo 7 phần thư ký ghi (TK 03/12): doanh thu và so sánh; SA, X-quang, bệnh lý; bác sĩ LS; lượt khám; cận lâm sàng theo nguồn; phẫu thuật can thiệp; bảng thứ 7 | Một phần | Mới (MN 05/12). Bảng 4, 6, 7 khác GB chuẩn và khác cả PPT của code: thiếu ngày làm việc, tổng thủ thuật không gồm PHCN, bảng 7 theo dịch vụ thay vì bác sĩ CĐHA (GAP §10.2). Cần sửa về đúng mẫu |
| F21 | Bổ sung dịch vụ trong tuần | Nhập thêm mã, tên, đơn giá, số lượng, khoa chỉ định/thực hiện cho một tuần và một sheet chưa chốt; backend tính lại thành tiền, chặn lưu trùng | Có | Mới (MN 05/12). Quy tắc: [BUSINESS_RULES.md CR-08](BUSINESS_RULES.md). Báo cáo quan sát chưa ghi thư ký cần thao tác này; khoa chưa xem |
| F22 | Sản lượng theo tuần | Biểu đồ tổng sản lượng mỗi tuần trong file đang chọn; bảng sản lượng từng dịch vụ theo tuần, hai cột Nhóm A chỉ định / thực hiện | Có | Mới (MN 05/12). Hai cột có thể giao nhau, không cộng thành tổng |
| F23 | Đọc chỉ số giao ban từ file tuần | Đọc chỉ tiêu, doanh thu tham chiếu, bệnh lý, BI-RADS, tuổi, lượt khám theo bác sĩ nếu file có; thiếu mới cho nhập tay | Có | Mới (MN 05/12). Số trong file được ưu tiên ([BUSINESS_RULES.md CR-09](BUSINESS_RULES.md)) |

### 2.2. Ghi kết quả siêu âm (Vú Voice)

| # | Tính năng | Mô tả | Trạng thái | Ghi chú |
|---|---|---|---|---|
| S1 | Thu và chép lời | Micro → PhoWhisper-small INT8 local (từ 18/11; trước đó base), lọc nhiễu, tăng âm lượng micro yếu, hiện chữ trong lúc đọc. Bản 28/11 thêm giảm tiếng ồn nền đều (quạt) và bám mức ồn nền khi ngắt câu. Từ 30/11 có thêm **Cloud Voice**: nhận dạng bằng dịch vụ của trình duyệt, âm thanh rời khỏi máy; màn hình chọn **mặc định** khi trình duyệt hỗ trợ (GAP C6) | Có | Small: WER 19,8%, CER 10,1% trên 9 đoạn giọng máy (PW 18/11). Base: ~54% trên 486 đoạn giọng máy, ~35% khi không nhiễu (KQ 15/11). KQ 05/12: đúng từ 83,24% (WER ~16,8%) trên 56 cặp của bộ ghi âm giả lập, bản small sau sửa của nhánh speech (§2.3). Các bộ khác nhau, không so trực tiếp. Chế độ Cloud chưa được đo |
| S2 | Ca, nháp, khôi phục | Tự lưu nháp, khôi phục sau sự cố | Có | Lưu IndexedDB một trình duyệt |
| S3 | Trạng thái kiểm tra | Chờ bác sĩ kiểm tra → Đã kiểm tra; mốc giờ | Có | Tên người kiểm tra nhập tay, không phải chữ ký |
| S4 | Cảnh báo an toàn | Thiếu bên vú, số đo/đơn vị, phủ định, BI-RADS | Chưa | GAP T10; ưu tiên cao nhất nếu giữ speech. Bản 28/11 có: mức tin cậy ước tính (từ chỉ số nội bộ của mô hình và số chỗ hậu xử lý đã sửa, chưa hiệu chỉnh trên giọng người); cờ khi mất dấu tiếng Việt, lặp từ, có sửa theo giọng vùng miền; bản gốc / bản chuẩn hoá và nút xác nhận / khôi phục. **Chưa** có cảnh báo bên vú, số đo không đơn vị, phủ định. Nhánh speech chưa merge (MN-S 05/12): thêm cờ khi có lời đính chính "à không", "ờ không"; tín hiệu nhận dạng kém không còn bị cờ hậu xử lý che (GAP C5) |
| S5 | Khung câu mẫu | Theo thứ tự trường mô tả tổn thương, trái trước | Chưa | GAP T11 |
| S6 | Song ngữ | Bảng thuật ngữ do bác sĩ duyệt, gợi ý cặp câu | Chưa | GAP T12 |
| S7 | Thu âm bộ dữ liệu giả | Trang thu mẫu + 80 câu kiểm tra nhanh (đã có); generator mẫu Kỹ thuật – Mô tả – Kết luận; người thân đọc | Một phần | Chưa có generator; xem [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md). Bản 25/11 có thêm script tinh chỉnh mô hình (LoRA) chạy local, chưa có dữ liệu để chạy; tài liệu kỹ thuật kèm theo hướng dẫn thu giọng bác sĩ, khác ràng buộc [PROJECT_BRIEF.md §4](PROJECT_BRIEF.md) mục 5 ([RISK_ANALYSIS.md R19](RISK_ANALYSIS.md)) |
| S8 | Hậu xử lý bản chép | Chuẩn hoá đơn vị (mm, cm, ×) và thuật ngữ (BI-RADS, Doppler, sinh thiết…); sửa lỗi phát âm theo giọng Bắc/Trung/Nam; loại từ đệm và câu ảo giác của mô hình; mọi thay đổi ghi log | Một phần | Mới (MN 28/11). Chỉ chạy trên bản chép cuối mỗi câu. Thử 28/11: "12 à không 13 mm" thành "12 13 mm" vì "à không" bị coi là từ đệm, mất dấu hiệu bác sĩ tự sửa số (có ghi log; GAP C2). Nhánh speech chưa merge đã sửa: giữ nguyên cụm đính chính và gắn cờ; "centilít" → `cl` thay vì `ml`; không đổi một phần số đọc ghép (GAP C2, C8). Danh sách lỗi theo giọng vùng miền do code tự đặt, chưa đo trên giọng người |
| S9 | Nhận diện nhóm dịch vụ từ lời đọc | 7 nhóm (siêu âm, X-quang, MRI/CT, can thiệp, khám, giải phẫu bệnh/di truyền, phẫu thuật) theo từ khoá | Chưa | Có hàm trong code (MN 28/11) nhưng chưa gắn vào giao diện hay tính doanh thu; báo cáo quan sát chưa ghi nhu cầu này (GAP V5) |

Tài liệu kỹ thuật của code (25/11) ghi "≥ 99,99%" cho kết quả xuất ra và WER giảm còn ~5–6% sau tinh chỉnh. Đây là **mục tiêu của Tech Lead, chưa đo**; không dẫn lại như kết quả.

**Ngoài phạm vi:** kết nối HIS/EMR/PACS; ghi vào hồ sơ bệnh án; chữ ký điện tử; đối soát tiền thực thu với kế toán; luồng tiếp đón, điều phối phòng, quầy lễ tân; hành trình người bệnh liên khoa (code có, nên ẩn khỏi demo: GAP V1); chẩn đoán, gợi ý BI-RADS.

### 2.3. Kiểm thử kỹ thuật đã làm

Đây là **kiểm thử kỹ thuật trên dữ liệu giả lập**, không phải đo hiệu quả với người dùng. Đến 26/11 chưa thử với người dùng tại khoa (T4).

| Ngày | Kiểm thử | Kết quả | Nguồn |
|---|---|---|---|
| 30/10 | Đối chiếu số công cụ tính với bộ kết quả chuẩn giả lập đóng gói sẵn: 2.700 dòng mẫu, 182 phép (7 chỉ tiêu × 26 kỳ) | Sai số lớn nhất 0%. Bộ chuẩn do nhóm tạo, **chưa** có bộ chuẩn do khoa kiểm tra. Kết quả của code ngày 30/10; đã chạy lại 26/11 (dòng cuối) | KT 30/10 |
| 15/11 | Speech: 486 đoạn giọng máy đọc | Sai ~54% số từ; ~35% khi không có tiếng ồn | KQ 15/11, GATE1 |
| 15–16/11 | Luồng chính chạy đầu cuối trên 170 dòng | Chạy được; sửa 4 lỗi giao diện | GATE1 |
| 17/11 | Bộ kiểm thử tự động | 255/255 đạt | GATE1 |
| 18/11 | Speech: PhoWhisper-base/beam1 và small/beam5 trên 9 đoạn giọng máy (6 câu sạch, 2 câu có tiếng quạt, 1 đoạn im lặng) | Small: WER 19,8%, CER 10,1%; base: 26,7%, 14,1%; đoạn im lặng không sinh chữ. Mẫu rất nhỏ, một giọng máy, nhãn chưa nghe duyệt | PW 18/11 |
| 26/11 | Bộ kiểm thử tự động, kiểm toán doanh thu và build trên bản 26/11 | 283/283 test Node, 90/90 test Python đạt; kiểm toán 2.700 dòng, 182 phép, sai số lớn nhất 0%; build thành công | BCKT 26/11 |
| 28/11 | PM/BA chạy lại bộ kiểm thử tự động trên bản 28/11 (`9f11af1`) | 283/283 test Node đạt; 91/91 test Python có trong repo đạt (1 test chỉ có trên máy, ngoài Git, lỗi vì máy thiếu file âm thanh). README của code ghi 286 Node / 99 Python, chưa khớp số chạy lại. Không có số đo speech mới sau 18/11 | MN 28/11 |
| 05/12 | Speech: PhoWhisper-small INT8, không huấn luyện lại, giải mã file trên bộ ghi âm giả lập 104 file; ghép được 56 cặp với lời chuẩn (~18,8 phút, 4 nhóm thu). Chọn cấu hình trên 38 cặp, giữ riêng 18 cặp. So bản trước và sau các sửa của nhánh speech | Đúng từ (= 100% − WER), 56 cặp: 71,15% → 83,24%; 38 cặp chọn cấu hình: 72,46% → 83,60%; 18 cặp giữ riêng: 68,19% → 82,42% (WER 31,81% → 17,58%). 2 đoạn im lặng/nhiễu giả lập không sinh chữ. **Giới hạn:** 48 file chưa ghép được; nhãn chưa nghe duyệt độc lập; quy tắc hậu xử lý cũ đã viết dựa trên chính bộ này, nên 18 cặp giữ riêng không phải tập kiểm định độc lập; chưa ghi người đọc; không mô phỏng micro trình duyệt, không đo chế độ Cloud; chưa quy đồng số viết bằng chữ / chữ số, đơn vị. Tài liệu kỹ thuật tự so với mốc 90% (chưa đạt); mốc này không có trong bộ BA | KQ 05/12 |

## 3. Yêu cầu chức năng (FR)

| ID | Yêu cầu | Story | Ưu tiên |
|---|---|---|---|
| FR-01 | Nhận file Export mà không bắt thư ký sửa tay cấu trúc; báo rõ cột thiếu và không ghi gì khi thiếu cột bắt buộc | US-R1 | Must |
| FR-02 | Mỗi lượt dịch vụ là một dòng; giữ file, sheet, dòng nguồn | US-R1 | Must |
| FR-03 | Áp quy tắc phạm vi theo danh mục đã duyệt; dòng không khớp quy tắc nào vào hàng chờ | US-R2 | Must |
| FR-04 | Danh mục quy tắc, giá, gói có phiên bản và ngày hiệu lực; chỉ admin sửa | US-R3 | Must |
| FR-05 | Tính 5 nguồn doanh thu (ngoại trú, nội trú, CK khác, SKTQ, upsale) và % so với chỉ tiêu, TB 6 tháng theo [BUSINESS_RULES.md §1, §10](BUSINESS_RULES.md) (CT-BS) | US-R4 | Must |
| FR-06 | Chốt theo ngày; lượt tra sau chỉ hiện dòng mới so với lần chốt trước | US-R5 | Must |
| FR-07 | Bảng đối chiếu Report \| OH \| Máy cho từng dịch vụ chính, có cột lý do | US-R6 | Should |
| FR-08 | Nội trú: danh sách chuyển kỳ, tự nhắc ở tuần sau | US-R7 | Should |
| FR-09 | Xuất PPT đúng 22 slide của GB chuẩn (thứ tự, tiêu đề, cột bảng); mỗi bảng ghi đơn vị đếm; không tự điền họ tên, mã khách vào slide ca bệnh | US-R8 | Must |
| FR-10 | Ô ghi chú biến động khi chênh lệch so với kỳ trước vượt ngưỡng cấu hình | US-R9 | Should |
| FR-11 | Sheet số nhận từ bên ngoài (SKTQ, upsale), đối chiếu số ca SKTQ với OH | US-R10 | Should |
| FR-12 | Speech: chép lời liên tục, không mất đoạn khi bấm Dừng | US-S1 | Must |
| FR-13 | Speech: cảnh báo khi kết luận thiếu bên vú hoặc có số đo không đơn vị | US-S2 | Must |
| FR-14 | Speech: bác sĩ soát trước khi kết quả được đánh dấu hoàn tất | US-S3 | Must |
| FR-15 | Speech: gợi ý câu tiếng Anh từ bảng thuật ngữ đã duyệt, không dịch máy tự do | US-S4 | Could |
| FR-16 | Xuất Excel theo khung "File mẫu" (K1–K15); đọc được sheet tuần dù cột/dòng xê dịch | US-R1, US-R8 | Must |
| FR-17 | Tính 22 chỉ số theo CT-01 – CT-22; kiểm thử tự động: cùng đầu vào → cùng kết quả với công thức bác sĩ (sai số 0 đồng, 0 ca) | US-R4, US-R8 | Must |

## 4. Yêu cầu phi chức năng (NFR)

| ID | Yêu cầu | Hiện trạng |
|---|---|---|
| NFR-01 | Chạy hoàn toàn trên máy; không gửi dữ liệu ra dịch vụ AI bên ngoài | Đạt |
| NFR-02 | Không lưu PID, tên khách trong Git; dữ liệu đi kèm là giả lập | Đạt. Lưu ý: từ 28/11 code nhận thêm họ tên, ngày sinh, tuổi; tệp sao lưu (F8) chứa toàn bộ dữ liệu này ở dạng đọc được, cần quy định nơi lưu |
| NFR-03 | Giới hạn nhập: 100 MB/file, 100 file, 100.000 dòng; vượt thì báo, không tự cắt | Đạt |
| NFR-04 | Thư ký cài và chạy được không cần lập trình viên | **Chưa đạt**: cần Node 22, Python 3.12, build, 3 cổng |
| NFR-05 | Mọi số trên slide truy ngược được về dòng nguồn | Đạt với số trong snapshot |
| NFR-06 | Speech: chữ đầu xuất hiện ≤ 3 giây trên máy CPU 8 GB | Đạt (1,8 giây, một lần đo trên âm thanh tổng hợp, 15/11) |
| NFR-07 | Speech: dữ liệu ca không mất khi tải lại trang | Đạt trên cùng trình duyệt; ca speech chưa có sao lưu, không đồng bộ (sao lưu một tệp ở F8 chỉ cho kho dashboard) |
| NFR-08 | Mã nguồn bảo trì được bởi người ngoài nhóm | **Chưa đạt**: dòng code rất dài, logic trùng JS/Python |
| NFR-09 | Tài khoản và phiên đăng nhập được bảo vệ | Đạt theo kiểm thử kỹ thuật (MN 28/11): mật khẩu băm scrypt, tối thiểu 12 ký tự; giới hạn đăng nhập sai theo IP và tên; tối đa 5 phiên mỗi tài khoản; thu hồi phiên khi đổi mật khẩu; chặn gọi API từ trang khác; admin khoá / mở tài khoản, đặt lại mật khẩu, xem nhật ký và sao lưu cơ sở dữ liệu bằng lệnh. Chưa có đánh giá bảo mật độc lập |

## 5. Tiêu chí chấp nhận cho đợt đo thử

1. Chạy được trên **file Export có cấu trúc cột thật** (giá trị giả lập).
2. Quy tắc tính theo công thức bác sĩ (CT-BS) và File mẫu của khoa; không cần phiếu ký: đi theo cách thư ký khoa đang trực tiếp làm; phía khoa còn đang hoàn thiện, chưa thống nhất chính thức (03/12).
3. PPT sinh ra theo GB chuẩn: slide 1–10 có số khớp CT-BS và quy tắc đã ký; slide 11–22 giữ đúng khung. Excel theo khung "File mẫu".
4. Một tuần đo thử có số phút và số chỗ bị hỏi so được với baseline: [USER_TEST_PLAN.md](USER_TEST_PLAN.md).
5. Kiểm thử bằng dữ liệu **giả lập tạo mới cùng cấu trúc** bảng số liệu tuần; file thật của khoa không đưa vào repo.
