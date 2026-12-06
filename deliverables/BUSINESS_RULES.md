# Business Rules — Quy tắc tính doanh thu và yêu cầu ghi kết quả

> Status: v2.4 · 05/12/2026 · Nguồn chính cho mọi quy tắc nghiệp vụ. **v2.4:** quy tắc không đổi. Cột Code của BR-07, BR-09, BR-12, BR-16, BR-21, BR-22, BR-24, BR-25 đối chiếu code bản 05/12 (`38357f6`, MN 05/12). Slide 8 sửa tên cột cuối thành "Khác" theo GB chuẩn. Thêm CR-05 – CR-09 ở §9. Chỗ code tính khác CT-BS: [GAP_ANALYSIS.md §10](GAP_ANALYSIS.md). **v2.3:** công thức tính của bác sĩ khoa (**CT-BS**) là **chuẩn tính toán** của dự án (PM/BA xác nhận 03/12); bảng công thức: [§10](#10-công-thức-chuẩn-theo-bác-sĩ-ct-bs). Cấu trúc bảng theo bảng số liệu tuần của khoa (**BSL**) và mẫu giao ban 22 slide (**GB chuẩn**): [DATA_DICTIONARY.md §1.1–§1.2](DATA_DICTIONARY.md). Repo chỉ ghi cấu trúc và công thức, không có số liệu. **Chưa quy tắc nào được Trưởng khoa xác nhận bằng văn bản**; phiếu xác nhận: [RULES_SIGNOFF.md](RULES_SIGNOFF.md). Trạng thái code đối chiếu bản 28/11 (`9f11af1`, MN 28/11); các cột Code ở §2–§3 không đổi so với `a03239e`. Quy tắc do code tự đặt: [§9](#9-quy-tắc-do-code-tự-đặt-chưa-có-trong-báo-cáo-quan-sát). Phân tích chênh lệch: [GAP_ANALYSIS.md](GAP_ANALYSIS.md).

**Nguyên tắc phiên bản:** khi các báo cáo ghi khác nhau, dùng **bản mới nhất**. Thứ tự ưu tiên: BC 16/11 → 03/11 → 02/11 → 31/10 → 30/10. Quy tắc nào bản mới không nhắc tới thì **giữ bản cũ**. Khi báo cáo quan sát và công thức của bác sĩ khác nhau, **theo công thức của bác sĩ (CT-BS)**. Quy tắc bị thay thế ghi ở [§7](#7-quy-tắc-đã-bị-thay-thế) để truy vết.

Trạng thái xác minh: **QS** = đã quan sát thư ký/bác sĩ làm · **LK** = theo lời kể · **MF** = có trong file mẫu của khoa (BSL) · **BS** = theo công thức tính của bác sĩ khoa (CT-BS), PM/BA xác nhận đúng 03/12 · **CXM** = còn chi tiết cần xác minh.
Trạng thái code: **Có** · **Một phần** · **Chờ** (code liệt kê trong `PENDING_RULES`, chưa tự áp) · **Chưa**.

## 1. Cấu trúc tổng doanh thu (bản hiện hành: CT-BS · GB chuẩn slide 2–3)

```
Doanh thu thực đạt = Ngoại trú + Nội trú + CK khác + SKTQ + Upsale              (5 nguồn)

Ngoại trú = Tổng bảng dịch vụ + Tổng chỉ định khác + Tổng XN máu
Nội trú   = Σ [Tổng doanh thu − (Dược + Vật tư)]   theo từng lượt nội trú
CK khác   = Σ số lượng × giá   (X-quang 3D, X-quang 2D, Siêu âm, MRI, MRI sàng lọc, Khác)
SKTQ      = SA × giá SKTQ + XQ 2D × giá SKTQ + XQ 3D × giá SKTQ
Upsale    = Σ số lượng × giá   (các chỉ định thêm hành chính thống kê trong tuần)

% so với chỉ tiêu              = Doanh thu thực đạt / Chỉ tiêu tuần
% so với TB tuần 6 tháng đầu năm = (tổng hoặc từng nguồn) / TB tuần 6 tháng đầu năm cùng nguồn
```

| Nguồn | Cách tính (CT-BS) | Lấy số từ | Khoa tự kiểm soát? | Xác minh |
|---|---|---|---|---|
| Ngoại trú | Bảng dịch vụ (Số lượng × Giá) + Chỉ định khác (theo bác sĩ LS) + XN máu | Report, OH | Có | BS |
| Nội trú | Mỗi lượt nội trú: Tổng − (Dược + Vật tư). **Không trừ giường** (BR-09) | Hệ thống | Có | BS |
| CK khác | Bảng riêng (BR-20). Chỉ định lẻ của khách SKTQ cũng thuộc CK khác | Report | Có | BS |
| SKTQ (khu B, khu C) | Số ca SA, XQ 2D, XQ 3D × đơn giá SKTQ (BR-12) | File SKTQ | Không | BS |
| Upsale | Các chỉ định thêm × giá; hành chính thống kê theo ngày, danh sách dịch vụ **không cố định** (BR-14) | Hành chính | Không | BS · QS |

**Giá:** giá Nhóm A, giá upsale và giá CK khác **bằng nhau** (cùng bảng giá); SKTQ có đơn giá riêng (CT-BS). Ba định nghĩa tiền vẫn cùng được cộng vào tổng: nội trú tính **sau trừ chi phí**, SKTQ tính **ca × đơn giá**, XN máu tính **theo bill** (BR-08).

**Upsale cộng riêng**, số do hành chính tổng hợp; không nằm trong chỉ định lẻ (nhóm xác nhận 17/11; CT-BS).

## 2. Phạm vi "thuộc Nhóm A" (bản hiện hành: BC 02/11)

| ID | Quy tắc | Nguồn | Xác minh | Code |
|---|---|---|---|---|
| BR-02 | Dịch vụ thuộc **danh mục dịch vụ vú** thì tính cho Nhóm A **dù khoa nào chỉ định**, sau khi trừ phần trong gói và SKTQ. Thư ký dùng **mẹo** "tên có chữ *vú*" để nhận ra (BC 02/11; PM/BA 18/11: đây chỉ là mẹo). Lọc bảng giá công khai cho thấy mẹo này bỏ sót 35 dịch vụ (hạch nách, hạch gác, CA 15-3, nhuộm ER/PR/HER2…) và có thể tính thừa 49 dịch vụ thuộc khoa khác (thẩm mỹ, xạ trị…). Danh mục khoa tính: **các dòng cố định của bảng dịch vụ trong File mẫu (K1)** (PM/BA 03/12); [BREAST_SERVICES.md](BREAST_SERVICES.md) chỉ để tham khảo | BC 02/11 8:55; bảng giá 03/04/2026 | QS · MF | Chưa |
| BR-03 | Chỉ định do **bác sĩ IVF** ra thì không tính cho Nhóm A (ngoại lệ của BR-02) | BC 02/11 15:40 | QS | Chờ |
| BR-04 | **Nhuộm hoá mô:** khoa nào thực hiện thì khoa đó hưởng | BC 31/10 (giữ, bản sau không đổi) | LK | Chưa |
| BR-13 | **Chuyên khoa khác (CK khác)** | Từ 03/12 tính bằng **bảng riêng** theo BR-20 (CT-BS), thay cho phép trừ Tổng − (khu A + SKTQ). Khách do bác sĩ khoa khác khám: không VIP thì giải trình; VIP thì nhờ nơi thực hiện tra | CT-BS; BC 16/11, 02/11 | BS · QS | Một phần |
| (code) | Tính khi **khoa chỉ định = Nhóm A**; ca **khoa khác chỉ định, Nhóm A thực hiện** bị loại | `revenueAI.mjs` | — | Có · **lệch BR-02** (28/11 không đổi; khối doanh thu toàn khoa tách riêng luồng này để xem, không tính vào Nhóm A) |

Code cần đổi sang BR-02 + BR-03 + BR-04: [GAP_ANALYSIS.md L1](GAP_ANALYSIS.md).

## 3. Quy tắc theo bảng (bản hiện hành)

| ID | Bảng | Quy tắc hiện hành | Nguồn | Xác minh | Code |
|---|---|---|---|---|---|
| BR-06 | Siêu âm — tổng | Tổng SA lấy **OH làm gốc**: file Export OH theo máy ultrasound, khoảng một tuần; **một cột** trong file có sẵn 4 giá trị: tổng, SKTQ, OPD + IPD, pack OPD. File phòng SA không làm nguồn chính | BC 16/11 | QS | Chưa |
| BR-06a | Siêu âm 2 bên — lẻ (Nhóm A) | **SA Nhóm A = Tổng SA trên OH − Σ SLUT − SKTQ − CK khác − Upsale.** Tổng SA trên OH = Nhóm A + Upsale + SKTQ + CK khác (+ phần trong gói). Tổng chỉ định SA của các bác sĩ LS = Nhóm A + Upsale | CT-BS; BC 16/11; nhóm xác nhận 17/11 | BS | Một phần (chưa trừ SLUT 3, CK khác, upsale) |
| BR-06b | X-quang — lẻ | Trừ SLUT 2, **SLUT 4 nếu có** | BC 02/11; nhóm xác nhận 17/11 | QS | Một phần (chưa trừ SLUT 4) |
| BR-06c | SKTQ — kiểm chéo | **OH** cho tổng ca SA nguồn SKTQ (giá SKTQ); **Report** cho chỉ định lẻ của khách SKTQ (giá Nhóm A). Doanh thu khoa (SA) = Chỉ định lẻ + OPD + IPD, theo giá khoa | BC 16/11 | QS | Chưa |
| BR-07 | Tái khám | Khách có **≥ 2 lượt khám trong tuần đó, ở Nhóm A** là tái khám; giá khác không tái khám; đếm theo từng bác sĩ | BC 02/11, 16/11; PM/BA 03/12 | QS · LK | Một phần (05/12: đếm dòng dịch vụ "tái khám" hoặc lấy bảng bác sĩ trong file; chưa xác định ≥ 2 lượt, GAP D5) |
| BR-08 | XN máu | Lấy tiền xét nghiệm theo **giá chưa có BHXH** (PM/BA 03/12); bill xem ở Payments, không có thì ở Charges; nhiều bill thì cộng | BC 31/10 (giữ) | QS · CXM (bỏ dòng có BHXH hay lấy phần tự trả, GĐ-19) | Chờ |
| BR-09 | Nội trú | **DT = Tổng doanh thu − (Dược + Vật tư)**, tính cho từng lượt nội trú rồi cộng; **không trừ giường**. Tính vào **tuần ra viện**; khách còn nằm viện chuyển sang tuần sau. Khoảng lọc 7:00 thứ Hai – 23:59 Chủ nhật | CT-BS; BC 02/11, 03/11, 16/11 | BS · QS | Chờ (code lọc theo ngày hoàn thành; 05/12 vẫn cộng nguyên tiền nội trú, chưa trừ Dược + Vật tư, GAP D2) |
| BR-10 | Thanh toán | Dòng **Unpaid** trên Report **vẫn được tính** vào số lượng, và doanh thu tính từ số lượng đó. Riêng ca Unpaid của ngày cuối tuần: thư ký kiểm tra trên eForm khách đang trong lượt khám | BC 31/10; PM/BA quan sát, xác nhận 18/11 | QS | Chưa |
| BR-11 | Cận lâm sàng | **Phiếu khám không tính** vào số liệu cận lâm sàng | BC 03/11 (giữ) | QS | Chờ |
| BR-12 | SKTQ và số liệu bệnh lý | **DT SKTQ = SA × giá + XQ 2D × giá + XQ 3D × giá** (giá SKTQ). Số liệu bệnh lý lấy từ các **sổ siêu âm** (các phòng siêu âm khu A, khu B, khu C; mỗi lượt một dòng có mã khách, ngày sinh, BI-RADS cao nhất, đánh dấu XQ 2D/3D, bác sĩ thực hiện, nguồn khách): **Số lượt SA** = số dòng có mã khách trong kỳ; **Bệnh lý = BR2 + BR3 + BR4 + BR5** (BR4 gồm 4A, 4B, 4C; BI-RADS 1 không tính bệnh lý); tỷ lệ bệnh lý, % BR4, % BR5 = chia cho số lượt SA; **XQ ≥ 40 tuổi** = dòng có XQ 2D hoặc 3D và tuổi từ 40 đến dưới 120; XQ < 40 = tổng XQ − XQ ≥ 40; **tuổi = năm hiện tại − năm sinh** → GB chuẩn slide 4–5 | CT-BS; BC 31/10; PM/BA 18/11 | BS | Một phần (05/12: bệnh lý lấy số trong file hoặc nhập tay; BR4/BR5 không tự đếm khi có 4A/4B/4C; XQ ≥ 40 đếm khách và tuổi > 40, GAP D6, D7) |
| BR-14 | Upsale | Khách SKTQ xuống khu A khám chuyên sâu và được bác sĩ Nhóm A chỉ định thêm; **cộng riêng**; hành chính thống kê theo ngày, có chỉ định nào ghi chỉ định đó (bảng không cố định; thường gặp: X-quang 3D/2D, siêu âm vú, vi mạch, đàn hồi mô, MRI thường/sàng lọc, CNB, FNA, xét nghiệm tế bào, VABB, VAE, CAS, mô bệnh học). **Slide 5:** X-Quang = XQ 3D + XQ 2D; SÂ = siêu âm vú + vi mạch + đàn hồi mô; MRI = thường + sàng lọc; FNA. **Khám chuyên khoa** = tổng 4 cột; **tỷ lệ khám chuyên khoa = khám chuyên khoa / bệnh lý** | CT-BS; BC 16/11; nhóm xác nhận 17/11 | BS · QS | Một phần |
| BR-15 | Chỉ định khác | Bác sĩ tự nhập: Tên bác sĩ, Ngày, Mã dịch vụ, Ngày làm, Tiền. Trong bảng số liệu tuần: nhóm theo từng bác sĩ lâm sàng; bác sĩ không có chỉ định ghi "Không". Tổng chỉ định khác cộng vào ngoại trú | BC 02/11 (giữ); MF; CT-BS | QS · BS | Một phần |
| BR-16 | Lượt khám, tái khám | Đếm có hẹn + không hẹn trên EMR: lọc *Hoàn thành khám*, rồi bỏ lọc để có cả lượt đến xem kết quả. **Slide 7:** mỗi bác sĩ LS: Số lượt, Số ngày, Tái khám; **Tổng lượt khám** = Σ lượt; **Tổng tái khám** = Σ tái khám; **Tỷ lệ tái khám = Tổng tái khám / Tổng lượt khám** | CT-BS; BC 02/11 | BS · QS | Một phần (05/12: PPT có ngày làm việc nhập tay, tổng lượt, tỷ lệ; màn hình 7 bảng bỏ ngày làm việc và tỷ lệ, GAP E1) |
| BR-17 | X-quang ngực thẳng | Trên Report chọn **tất cả các khoa** rồi lấy phần khoa mình | BC 31/10 (giữ) | QS | Chưa |
| BR-19 | Kỳ báo cáo | Thư ký làm phần lớn số liệu chiều thứ Bảy, hoàn thiện và dựng PPT thứ Hai, giao ban thứ Ba. Bảng số liệu: mỗi tuần một sheet chép từ sheet khung "File mẫu", đặt tên theo khoảng ngày thứ Hai–thứ Bảy | BC 02/11, 16/11; MF | QS · MF | Một phần (có chốt snapshot) |
| BR-20 | CK khác | **Bảng riêng:** X-quang 3D, X-quang 2D, Siêu âm, MRI, MRI sàng lọc, Khác × Số lượng × Giá (giá như Nhóm A). Tổng bảng là nguồn CK khác của §1. **Chỉ định lẻ của khách SKTQ thuộc CK khác.** Sổ siêu âm có cột nguồn khách: bác sĩ LS của Nhóm A (= PK Nhóm A), "SKTQ" hoặc "CK khác" | CT-BS | BS | Chưa |
| BR-21 | Chỉ tiêu, TB 6 tháng | Nhập tay **Chỉ tiêu tuần** và **Doanh thu TB/tuần 6 tháng đầu năm** cho tổng và từng nguồn. % so với chỉ tiêu = Thực đạt / Chỉ tiêu; % so với TB = Thực đạt / TB cùng nguồn → GB chuẩn slide 2–3. Thư ký còn ghi so sánh doanh thu tổng với **chỉ tiêu bệnh viện**, tức chỉ tiêu bệnh viện giao cho khoa (§8 câu 9) | CT-BS; TK 03/12 | BS | Một phần (05/12: không còn chia năm cho 52; màn hình 7 bảng nhập chỉ tiêu và doanh thu tham chiếu theo kỳ, PPT lấy chỉ tiêu năm đã nhập hoặc số đọc từ file; chưa có % theo từng nguồn, GAP D1) |
| BR-22 | Công việc theo bác sĩ | Bảng dịch vụ có hai nhóm cột đếm theo người: bác sĩ CĐHA (người thực hiện) và bác sĩ LS (người chỉ định). **Slide 6 (bác sĩ LS):** mỗi bác sĩ LS: SLUT, **MRI** = MRI thường, **MRI SL** = MRI sàng lọc, **ĐHM** = ĐHM 1 bên + 2 bên, **VM** = vi mạch 1 bên + 2 bên, CEM; thêm dòng CK khác (nhập tay); dòng Tổng = cộng các bác sĩ + CK khác; số 0 hiện dấu "-". **Slide 10 (bác sĩ CĐHA):** mỗi bác sĩ: Siêu âm, X-quang, MRI, Can thiệp (chỉ định); dòng Tổng = cộng các bác sĩ có trên slide | CT-BS | BS | Một phần (05/12: PPT slide 6 có dòng Tổng, chưa có dòng CK khác; slide 10 theo bác sĩ CĐHA. Màn hình 7 bảng: bảng 3 thiếu dòng CK khác và Tổng, bảng 7 theo dịch vụ thay vì bác sĩ, GAP E3, E5) |
| BR-23 | Nhóm "Khác" trong bảng dịch vụ | Cuối bảng dịch vụ có nhóm "Khác" (điện tim, lưu viện trong ngày, phục hồi chức năng…). Tổng bảng dịch vụ = Σ mọi dòng Thành tiền | CT-BS | BS | Chưa |
| BR-24 | Cận lâm sàng theo nguồn | **Slide 8:** 3 dòng nguồn **PK Nhóm A · CK khác · SKTQ + Upsale** × cột SA 2D 1 bên, SA 2D 2 bên, SA 3D, SA Elasto, SA VM, XQ 2D 1 bên, XQ 2D 2 bên, XQ 3D 1 bên, XQ 3D 2 bên, CEM, MRI, Khác (tên cột theo GB chuẩn slide 8); **Tổng** mỗi nguồn = cộng các cột | CT-BS; GB chuẩn | BS | Một phần (05/12: 3 nguồn × 11 cột kỹ thuật, có Tổng; thiếu cột Khác ở cả màn hình và PPT, GAP E4) |
| BR-25 | Phẫu thuật – thủ thuật | **Slide 9:** VAE, VABB, FNA, CNB, CAS, Hút áp xe, Định vị/marker, Hút dịch tụ, Tiểu phẫu, Phẫu thuật, PHCN; **Tổng chỉ định** = cộng 11 cột; kèm bác sĩ thực hiện (nhập tay). **As-is (TK 03/12):** bác sĩ tự đếm số ca, thư ký điền tay vào sheet tổng; mục tiêu là đếm thẳng từ bảng dịch vụ theo công thức, không ô nhập tay số ca | CT-BS; TK 03/12 | BS | Một phần (05/12: PPT tự đếm 11 loại từ dòng dịch vụ, tổng gồm PHCN; màn hình 7 bảng không cộng PHCN, GAP E2) |

## 4. Gói SLUT (bản hiện hành: BC 30/10, nhóm xác nhận là SLUT 1–4)

| Gói | Khám | Siêu âm | X-quang | MRI |
|---|:-:|:-:|:-:|:-:|
| SLUT 1 | ✓ | ✓ | | |
| SLUT 2 | ✓ | ✓ | ✓ | |
| SLUT 3 | ✓ | ✓ | | ✓ |
| SLUT 4 | ✓ | | ✓ | ✓ |

- Tên **SLUT**: nhóm hiểu là *sàng lọc ung thư* (PM/BA, 18/11). Báo cáo quan sát ghi "Gói 1–4" ("4 gói khám cơ bản", BC 30/10); tên gọi cần khoa xác nhận.
- **Quy tắc trừ gói (theo công thức ô Số lượng trong sheet tuần của khoa; PM/BA xác nhận 03/12):** số lẻ = số tra được − phần trong gói − SKTQ − CK khác − upsale (phần nào có). Phần trong gói: **Khám vú** trừ SLUT 1 + SLUT 2; **Siêu âm 2 bên** trừ SLUT 1 + SLUT 2; **X-quang 3D** trừ SLUT 2 (X-quang trong SLUT 2 là 3D); X-quang 2 bên không trừ gói. Công thức không trừ SLUT 3, SLUT 4. Cột từng bác sĩ LS trừ theo cùng quy tắc.
- Không có bước "chọn gói": số khách từng gói SLUT 1–4 nhập riêng mỗi gói một dòng trong bảng dịch vụ (PM/BA 03/12).
- **Trong bảng số liệu tuần (MF):** bảng dịch vụ có 4 dòng SLUT 1–4 riêng; ở một số sheet, ô Số lượng nhập dạng tổng − SKTQ − Σ SLUT (khám vú trừ SLUT 1–2; siêu âm 2 bên trừ SKTQ và SLUT 1–2; X-quang 2 bên trừ SKTQ; XQ 3D 2 bên trừ SLUT 2). Khám vú có bị trừ gói và SLUT 2 trừ vào XQ 2D hay 3D: CXM (§8).
- Code mới có SLUT 1, SLUT 2 (+ SKTQ, gói khác). Cần thêm SLUT 3, SLUT 4 và dịch vụ MRI: [GAP_ANALYSIS.md L3](GAP_ANALYSIS.md).

## 5. Đơn vị đếm

Các slide đang dùng bốn đơn vị khác nhau mà không ghi rõ (BC 02/11, 03/11):

| Đơn vị | Nghĩa | Đang dùng ở (CXM) |
|---|---|---|
| Chỉ định | Mỗi dịch vụ được chỉ định là 1 | Can thiệp (CĐHA), upsale, bác sĩ lâm sàng |
| Ca đã làm | Chỉ định đã Completed | CV bác sĩ CĐHA |
| Lượt khám | Mỗi lần khách đến là 1 | Số lượt khám bác sĩ lâm sàng |
| Khách | Mỗi PID là 1 | Bảng tái khám |

**Report và OH khác nhau vì khác đơn vị đếm, không phải vì một bên sai** (BC 16/11): Report đếm theo mã chỉ định; OH gồm cả chỉ định trong gói tổng quát. Hai trang đang được dùng cho hai phần khác nhau (§3 BR-06c).

## 6. Yêu cầu nghiệp vụ cho ghi kết quả siêu âm (speech)

Bộ dữ liệu giả xây từ các yêu cầu này: [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md).

| ID | Yêu cầu / quan sát | Nguồn | Code |
|---|---|---|---|
| SP-01 | Bác sĩ đọc trong lúc tay thao tác đầu dò, không tự gõ được | BC 09/11 | Có (thu micro rảnh tay) |
| SP-02 | Lời đọc kết quả xen lời tư vấn, câu hỏi của khách, lời trấn an | BC 07/11, 10/11, 11/11, 12/11 | Một phần (28/11: loại một số từ đệm và câu của người ghi như "em ghi tiếp nhé"; chưa tách lời tư vấn, câu hỏi của khách) |
| SP-03 | **Trái/phải:** quy định **khám** bên trái trước (có bác sĩ khám phải trước do thuận tay); bác sĩ thường đọc trái trước. **Mẫu in** cố định phải trước, trái sau. Không dựa vào thứ tự đọc để gán bên | BC 04/11, 05/11, 18/11 | Chưa |
| SP-04 | Kết quả có 3 phần: **Kỹ thuật – Mô tả – Kết luận**. Mô tả theo câu mẫu cố định; tổn thương theo thứ tự: vị trí, khoảng cách núm vú, hồi âm, hình dạng, bờ, ranh giới, trục, kích thước. Có nhánh riêng cho ca đặc biệt (túi ngực) | BC 04/11; nhóm xác nhận 17/11 | Chưa (một ô tự do) |
| SP-05 | **Song ngữ Việt–Anh:** khách nước ngoài, khách VIP; yêu cầu có thể đến muộn; file Excel mẫu song ngữ khó tìm | BC 11/11, 12/11 | Chưa |
| SP-06 | Bác sĩ **soát và sửa** bản thư ký ghi trước khi in | BC 12/11 | Có (trạng thái chờ bác sĩ kiểm tra) |
| SP-07 | Thư ký ghi số trước, sửa câu sau; có khi ghi giấy rồi nhập lại; hoàn thiện form sau khi bác sĩ khám xong | BC 05/11, 07/11, 12/11 | Một phần |
| SP-08 | Báo cáo tạo trên HIS → kiểm tra trên Imaging → in có **chữ ký số** | BC 02/11 | Ngoài phạm vi (giữ điểm kiểm soát này) |
| SP-09 | Lời đọc có thể gồm **tiền sử** và **kết quả cũ từ bệnh viện khác** | BC 09/11, 12/11 | Chưa phân biệt |
| SP-10 | PACS lưu ảnh đầu và cuối, cho mốc thời gian siêu âm khách quan | BC 10/11 | Chưa (cần mentor cho phép) |
| SP-11 | OH sắp có **quick text** để điền nhanh | BC 04/11 | Rủi ro trùng: [RISK_ANALYSIS.md R09](RISK_ANALYSIS.md) |
| SP-12 | Máy siêu âm có AI tích hợp nhưng bác sĩ chưa dùng thành thạo | BC 09/11 | Ngoài phạm vi |

## 7. Quy tắc đã bị thay thế

| Quy tắc cũ | Nguồn | Thay bằng |
|---|---|---|
| Tổng = Ngoại trú (XN máu + Chỉ định khác + Chỉ định lẻ) + Nội trú | BC 02/11 15:55 | Tổng 4 phần (BC 16/11), rồi 5 nguồn (§1, CT-BS) |
| Phạm vi: service line Nhóm A hoặc bác sĩ Nhóm A chỉ định/thực hiện | BC 31/10 | BR-02: dịch vụ vú tính cho Nhóm A dù khoa nào chỉ định (BC 02/11); phạm vi theo danh mục dịch vụ, chữ "vú" chỉ là mẹo (PM/BA 18/11) |
| Chuyên khoa khác: gán theo bác sĩ thực hiện; chỉ ghi khi tên liên quan đến vú | BC 30/10, 31/10 | BR-13 phép trừ (BC 16/11) |
| SA lẻ = Tổng − Σ gói − SKTQ | BC 02/11 | BR-06a, trừ thêm chuyên khoa khác (BC 16/11) |
| Tổng 4 phần = Ngoại trú + Nội trú + SKTQ + Upsale; CK khác nằm trong ngoại trú | BC 16/11 | §1: 5 nguồn, CK khác là nguồn riêng (CT-BS) |
| Nội trú = Tổng − giường − dược − VTTH thường − VTTH y tế | BC 31/10 | BR-09: Tổng − (Dược + Vật tư), không trừ giường (CT-BS) |
| SA lẻ = Tổng (OH) − SKTQ − Σ SLUT − CK khác | BC 16/11 | BR-06a: trừ thêm Upsale (CT-BS) |
| CK khác = Tổng − (khu A + SKTQ) (phép trừ) | BC 16/11 | BR-20: bảng riêng theo dịch vụ (CT-BS) |
| Tổng SA lấy từ file phòng SA / lọc tay trên OH | BC 02/11 | BR-06 file Export OH theo máy, cột 4 nhóm (BC 16/11) |

## 8. Câu hỏi còn lại cho Trưởng khoa

Không còn câu hỏi mở. Quy tắc hiện hành theo công thức bác sĩ (CT-BS) và File mẫu của khoa; không cần phiếu ký: đi theo cách thư ký khoa đang trực tiếp làm; phía khoa còn đang hoàn thiện, chưa thống nhất chính thức (03/12). [RULES_SIGNOFF.md](RULES_SIGNOFF.md) giữ làm bảng tra.

**Đã trả lời 03/12** (PM/BA theo thư ký khoa; cách tính theo công thức trong file của khoa):

| # | Câu hỏi cũ | Trả lời | Áp dụng |
|---|---|---|---|
| 2 | Chỉ định khớp nhiều gói thì quầy chọn gói nào? | Không có tình huống này: số khách từng gói nhập riêng mỗi gói một dòng | §4 |
| 3 | Tái khám "≥ 2 lượt" tính trong khoảng nào, ở khoa nào? | ≥ 2 lượt **trong tuần đó, ở Nhóm A** | BR-07 |
| 4 | Đánh dấu danh mục dịch vụ vú | Đã có: các dòng cố định của bảng dịch vụ trong File mẫu | BR-02 |
| 5 | XN máu có phần BHXH tính thế nào? | Tính theo **giá chưa có BHXH** | BR-08 |
| 6 | Ca 4A, 4B có cùng đơn giá SKTQ? | Không cần hỏi: doanh thu SKTQ = số ca × giá SKTQ, không phụ thuộc BI-RADS; BI-RADS chỉ dùng đếm bệnh lý | BR-12 |
| 7 | Khám vú có trừ SLUT 1–2? SLUT 2 trừ vào XQ 2D hay 3D? | Có; SLUT 2 trừ vào XQ 3D (công thức sheet tuần) | §4 |
| 8 | Dòng khu A trong bảng SKTQ có cộng vào doanh thu SKTQ? | Không, **chỉ để so sánh** | BR-12 |
| 9 | "Chỉ tiêu bệnh viện" là gì? | Chỉ tiêu bệnh viện giao cho khoa, tức chỉ tiêu ở BR-21 | BR-21 |
| 10 | SKTQ lấy từ những khu nào? | Khu B và khu C | BR-12 |
| 11 | Slide 5 UpSale còn dùng? | Thư ký thấy nên có: giữ | US-R8 AC1 |

Đã có câu trả lời theo công thức bác sĩ (03/12): nội trú không trừ giường; CK khác là bảng riêng; ngoại trú = bảng dịch vụ + chỉ định khác + XN máu; chỉ tiêu tuần nhập tay; BI-RADS 1 không tính bệnh lý. Câu Unpaid (BC 31/10) đã có câu trả lời: vẫn tính (BR-10, PM/BA 18/11).

## 9. Quy tắc do code tự đặt (chưa có trong báo cáo quan sát)

CR-01 – CR-04 có trong code bản 28/11 và tài liệu kỹ thuật kèm theo (MN 28/11); CR-05 – CR-09 có từ code bản 05/12 (MN 05/12). Báo cáo quan sát chưa ghi nhận cách khoa làm ở các điểm này. Chúng ảnh hưởng tới số trên báo cáo nên cần khoa xem: [RULES_SIGNOFF.md mục G](RULES_SIGNOFF.md).

| ID | Quy tắc trong code | Ảnh hưởng | Xác minh |
|---|---|---|---|
| CR-01 | Tiền từng dòng = đơn giá × số lượng, làm tròn nửa lên theo **từng dòng** rồi mới cộng (bộ tính `PRICE-QTY-2`). Giá lẻ, SKTQ, SLUT 1, SLUT 2, X-quang 2D/3D giữ riêng; không cộng giá gói cha với phần phân bổ dịch vụ con | Có thể lệch vài đồng so với cách cộng của thư ký khi số lượng lẻ | CXM |
| CR-02 | Dòng thiếu giá, giảm giá hoặc phân bổ gói thì **chưa đủ căn cứ**: không coi là 0, không tự bù, để đối soát. Dòng huỷ, chưa hoàn thành, ngoài kỳ, chưa chốt nguồn không vào tổng | Tổng có thể thấp hơn số khoa quen dùng cho tới khi đối soát xong | CXM |
| CR-03 | Chỉ coi các dòng là **cùng một người** khi trùng PID **và** họ tên có dấu, ngày sinh đầy đủ, tuổi khớp ngày sinh tại ngày chỉ định. Thiếu hoặc khác thì giữ riêng và cảnh báo; không gộp ca chỉ vì trùng PID | Ảnh hưởng đếm khách, tái khám (BR-07) và kiểm tra đủ thành phần gói | CXM |
| CR-04 | Tổng "doanh thu theo giá dịch vụ" là tổng giá dịch vụ hợp lệ, **chưa phải tiền thực thu** hay đã đối soát thanh toán, hoàn tiền | Không dùng để đối chiếu với kế toán | LK (tài liệu kỹ thuật của code) |
| CR-05 | Dòng có **nhiều bác sĩ** mà không ghi phân bổ (dạng "Bác sĩ A:2, Bác sĩ B:1") thì không chia đều; phần thiếu hoặc phân bổ vượt số lượng để ở dòng **Chưa phân bổ** (MN 05/12) | Bảng theo bác sĩ (slide 6, 7, 10) có thể có dòng Chưa phân bổ; khoa chưa nói cách thư ký xử lý trường hợp này | CXM |
| CR-06 | Gói `TRONGGOI` **không tự tính là SKTQ**. Nguồn SKTQ xác định bằng khoa chỉ định hoặc mã nguồn ghi rõ; dòng chưa rõ để ở **Chưa rõ nguồn** và cảnh báo (MN 05/12) | Bảng cận lâm sàng theo nguồn (slide 8) có thêm dòng Chưa rõ nguồn | CXM |
| CR-07 | Hai sheet tổng hợp **cùng một tuần** không cộng hai lần: ưu tiên sheet tuần đang chọn, chưa xác định được thì cảnh báo và chưa cộng tuần đó. Tuần tính từ thứ Hai đến Chủ nhật theo ngày hoàn thành, giờ Việt Nam (MN 05/12) | Khác BR-09 (lọc từ 7:00 thứ Hai) và BR-19 (sheet đặt tên thứ Hai – thứ Bảy) | CXM |
| CR-08 | **Dịch vụ bổ sung trong tuần:** người có quyền nhập thêm mã, tên, đơn giá, số lượng cho đúng một tuần và một sheet chưa chốt. Phải do Nhóm A chỉ định hoặc thực hiện. Đơn giá chỉ áp cho dòng đó; giá sau giảm để "chưa biết"; là số tổng hợp tuần, không phải hồ sơ người bệnh. Mã mới vào danh mục với nhóm "Dịch vụ khác". Chặn lưu trùng (MN 05/12) | Cộng vào doanh thu và sản lượng của tuần; báo cáo quan sát chưa ghi thư ký cần thao tác này | CXM |
| CR-09 | Chỉ tiêu, doanh thu tham chiếu, bệnh lý, BI-RADS, tuổi, lượt khám theo bác sĩ: **ưu tiên số ghi trong file** đúng nguồn, sheet, kỳ; số nhập tay không ghi đè số trong file. Ô trống là "chưa có dữ liệu", không coi là 0 (MN 05/12) | Phù hợp BR-21 (nhập tay chỉ tiêu) khi file không có số | CXM |

## 10. Công thức chuẩn theo bác sĩ (CT-BS)

Nguồn: công thức tính do bác sĩ khoa cung cấp (repo chỉ ghi công thức, không có số liệu). PM/BA xác nhận 03/12: **các công thức này đúng và là chuẩn tính toán của dự án**. Công cụ phải ra cùng kết quả với các công thức dưới đây khi dùng cùng số đầu vào. Bảng chỉ ghi công thức, không ghi số liệu. Kiểm thử dùng dữ liệu giả lập cùng cấu trúc.

| # | Chỉ số (slide) | Công thức |
|---|---|---|
| CT-01 | Ngoại trú (2–3) | Σ Thành tiền bảng dịch vụ + Σ Thành tiền chỉ định khác + Σ tiền XN máu |
| CT-02 | Thành tiền một dòng | Số lượng × Giá tiền; số lượng trống = 0 (cùng hướng với CR-01) |
| CT-03 | Nội trú (2–3) | Σ theo lượt nội trú [Tổng doanh thu − (Dược + Vật tư)] |
| CT-04 | SKTQ (2–3) | SA × giá + XQ 2D × giá + XQ 3D × giá (giá SKTQ) |
| CT-05 | Upsale (2–3) | Σ Số lượng × Giá các chỉ định thêm trong tuần |
| CT-06 | CK khác (2–3) | Σ Số lượng × Giá: XQ 3D, XQ 2D, Siêu âm, MRI, MRI sàng lọc, Khác |
| CT-07 | Doanh thu thực đạt (2) | Ngoại trú + Nội trú + SKTQ + Upsale + CK khác |
| CT-08 | % so với chỉ tiêu (2) | Thực đạt / Chỉ tiêu tuần (chỉ tiêu = 0 → để trống) |
| CT-09 | % so với TB tuần H1 (2–3) | Thực đạt (tổng hoặc nguồn) / TB tuần 6 tháng đầu năm cùng nguồn (TB = 0 → 0) |
| CT-10 | SA Nhóm A (lẻ) | Tổng SA trên OH − Σ SLUT − SKTQ − CK khác − Upsale |
| CT-11 | Số lượt SA (4–5) | Số dòng có mã khách trong kỳ, cộng các sổ siêu âm |
| CT-12 | Bệnh lý (4–5) | BR2 + BR3 + BR4 + BR5 (BR4 gồm 4A, 4B, 4C) |
| CT-13 | Tỷ lệ bệnh lý, % BR4, % BR5 (4–5) | Bệnh lý / Số lượt SA; BR4 / Số lượt SA; BR5 / Số lượt SA. Chữ trên slide: "Bệnh lý: … – BR4: … – BR5: …"; tỷ lệ làm tròn 1 chữ số thập phân, dấu phẩy |
| CT-14 | X-quang ≥ 40 / < 40 tuổi (4) | ≥ 40: dòng có XQ 2D hoặc 3D, tuổi 40 đến < 120; < 40 = Tổng XQ − (≥ 40); Số lượt XQ = (≥ 40) + (< 40); tuổi = năm hiện tại − năm sinh. Chữ trên slide của GB chuẩn ghi "> 40 tuổi", nhưng BSL ghi "≥ 40t" và số đếm theo ≥ 40 |
| CT-15 | Upsale theo nhóm (5) | X-Quang = XQ 3D + XQ 2D; SÂ = SA vú + vi mạch + đàn hồi mô; MRI = thường + sàng lọc; FNA |
| CT-16 | Khám chuyên khoa (5) | Tổng 4 nhóm CT-15; Tỷ lệ = Khám chuyên khoa / Bệnh lý |
| CT-17 | Bác sĩ LS (6) | ĐHM = ĐHM 1 bên + 2 bên; VM = VM 1 bên + 2 bên; MRI, MRI SL lấy đúng dòng; Tổng = Σ bác sĩ + dòng CK khác; 0 hiện "-" |
| CT-18 | Tái khám (7) | Tổng lượt = Σ lượt các bác sĩ LS; Tổng tái khám = Σ tái khám; Tỷ lệ = Tổng tái khám / Tổng lượt |
| CT-19 | CLS theo nguồn (8) | Tổng mỗi nguồn (PK Nhóm A, CK khác, SKTQ + Upsale) = Σ các cột của nguồn |
| CT-20 | Phẫu thuật – thủ thuật (9) | Tổng chỉ định = Σ 11 cột |
| CT-21 | Bác sĩ CĐHA (10) | Tổng SA / XQ / MRI / can thiệp = Σ các bác sĩ có trên slide |
| CT-22 | Bìa, tiêu đề lịch (1, 19) | Khoảng ngày dạng "dd/mm – dd/mm" lấy từ Từ ngày – Đến ngày của kỳ |

Slide 11–22 (trực, bệnh nhân theo dõi, sự cố, đào tạo, lịch, việc cần làm) không có công thức: giữ nguyên chữ khoa nhập; công cụ không tự điền họ tên, mã khách lên slide.
