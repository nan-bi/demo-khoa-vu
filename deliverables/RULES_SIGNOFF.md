\1
> **03/12: không cần ký.** Quy tắc đi theo cách thư ký khoa đang trực tiếp làm; phía khoa còn đang hoàn thiện, chưa thống nhất chính thức. Khi khoa đổi cách làm thì cập nhật theo. Quy tắc hiện hành = công thức bác sĩ (CT-BS) + File mẫu của khoa. Phiếu giữ làm **bảng tra** từng quy tắc; các ô Đúng/Sửa không cần điền.

> Status: v1.3 · 05/12/2026 · **v1.3:** thêm G5–G9 (quy tắc công cụ tự đặt ở code 05/12, BUSINESS_RULES CR-05 – CR-09) · Các dòng ghi nguồn **CT-BS** lấy theo công thức tính của bác sĩ khoa (PM/BA xác nhận đúng 03/12; bảng công thức: [BUSINESS_RULES.md §10](BUSINESS_RULES.md)); Trưởng khoa chỉ cần đánh dấu xác nhận · Người xác nhận: Trưởng khoa. Nội dung lấy từ [BUSINESS_RULES.md](BUSINESS_RULES.md) §1–§5 (bản hiện hành) và §9 (quy tắc do công cụ tự đặt, thêm 28/11), viết lại bằng lời thường để khoa đánh dấu nhanh. Thuật ngữ: [GLOSSARY.md](GLOSSARY.md).

**Vì sao cần khoa xác nhận:** đây là cách Nhóm A tính doanh thu nội bộ (dịch vụ nào tính cho khoa, gói nào bị trừ, tuần nào ghi nhận). Đây không phải kiến thức y khoa chung, nên không tra được trên mạng hay trong sách. Nhóm ghi lại các quy tắc này khi quan sát thư ký và bác sĩ làm báo cáo (29/10–16/11). Công cụ chỉ được dùng một quy tắc để ra **số chính thức** sau khi Trưởng khoa xác nhận quy tắc đó.

**Cách điền:** mỗi dòng đánh dấu một ô: **Đúng** / **Sửa** (ghi cách đúng ở cột Ghi chú) / **Không áp dụng**. Dòng nào chưa chắc thì để trống, nhóm sẽ hỏi lại. Dòng có dấu **?** là câu hỏi mở: khoa trả lời ở cột Ghi chú.

## A. Cấu trúc tổng doanh thu

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| A1 | §1 | Doanh thu thực đạt = **5 nguồn**: Ngoại trú + Nội trú + CK khác + SKTQ + Upsale | CT-BS | ☐ | ☐ | ☐ | |
| A2 | §1 | Ngoại trú = Bảng dịch vụ + Chỉ định khác + XN máu | CT-BS | ☐ | ☐ | ☐ | |
| A3 | BR-20 | CK khác có **bảng riêng**: X-quang 3D, X-quang 2D, Siêu âm, MRI, MRI sàng lọc, Khác × số lượng × giá. Chỉ định lẻ của khách SKTQ thuộc CK khác | CT-BS | ☐ | ☐ | ☐ | |
| A4 | §1 | Ba cách tính tiền cùng cộng vào tổng: nội trú **sau trừ chi phí**; SKTQ = **số ca × đơn giá**; XN máu **theo bill, giá chưa có BHXH** | BC 30/10, 31/10 | ☐ | ☐ | ☐ | |
| A5 | BR-14 | Upsale = chỉ định thêm cho khách SKTQ do bác sĩ Nhóm A đưa ra; **cộng riêng**, hành chính thống kê theo ngày, không nằm trong chỉ định lẻ | BC 16/11; nhóm 17/11; CT-BS | ☐ | ☐ | ☐ | |
| A6 | §1 | Giá Nhóm A, giá upsale và giá CK khác bằng nhau; SKTQ có đơn giá riêng | CT-BS | ☐ | ☐ | ☐ | |
| A7 | BR-21 | Chỉ tiêu tuần và doanh thu TB/tuần 6 tháng đầu năm (tổng và từng nguồn) nhập tay; % = Thực đạt / Chỉ tiêu, Thực đạt / TB cùng nguồn | CT-BS | ☐ | ☐ | ☐ | |

## B. Dịch vụ nào tính cho Nhóm A

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| B1 | BR-02 | Dịch vụ thuộc **danh mục dịch vụ vú** thì tính cho Nhóm A **dù khoa nào chỉ định**, sau khi trừ phần trong gói và SKTQ. Mẹo "tên có chữ vú" chỉ dùng để nhận ra dịch vụ | BC 02/11; nhóm 18/11 (danh mục) | ☐ | ☐ | ☐ | |
| B2 | BR-03 | Chỉ định do **bác sĩ IVF** ra thì **không** tính cho Nhóm A | BC 02/11 | ☐ | ☐ | ☐ | |
| B3 | BR-04 | **Nhuộm hoá mô:** khoa nào thực hiện thì khoa đó hưởng | BC 31/10 (theo lời kể) | ☐ | ☐ | ☐ | |
| B4 | BR-13 | Khách do bác sĩ khoa khác khám: không VIP thì giải trình; VIP thì nhờ tầng thực hiện tra | BC 02/11, 16/11 | ☐ | ☐ | ☐ | |
| B5 | BR-02 | Danh mục khoa tính = các dòng cố định của bảng dịch vụ trong File mẫu; không cần đánh dấu [BREAST_SERVICES.md](BREAST_SERVICES.md) | PM/BA 03/12 | ☐ | ☐ | ☐ | |

## C. Siêu âm, X-quang, SKTQ

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| C1 | BR-06 | Tổng siêu âm lấy từ **file Export OH theo máy ultrasound**; một cột trong file có sẵn 4 nhóm: tổng, SKTQ, OPD + IPD, pack OPD. File phòng siêu âm không làm nguồn chính | BC 16/11 | ☐ | ☐ | ☐ | |
| C2 | BR-06a | Siêu âm Nhóm A = Tổng SA trên OH − Gói (SLUT) − SKTQ − CK khác − Upsale | CT-BS; BC 16/11 | ☐ | ☐ | ☐ | |
| C3 | BR-06b | X-quang lẻ: trừ Gói 2 và Gói 4 (nếu có) | BC 02/11; nhóm 17/11 | ☐ | ☐ | ☐ | |
| C4 | BR-06c | Kiểm chéo SKTQ: **OH** cho tổng ca siêu âm nguồn SKTQ (giá SKTQ); **Report** cho chỉ định lẻ của khách SKTQ (giá Nhóm A) | BC 16/11 | ☐ | ☐ | ☐ | |
| C5 | BR-12 | Doanh thu SKTQ = số ca SA × giá + XQ 2D × giá + XQ 3D × giá (giá SKTQ). Bệnh lý = BI-RADS 2 + 3 + 4 + 5 (BI-RADS 4 gồm 4A, 4B, 4C); tỷ lệ chia cho số lượt siêu âm. X-quang ≥ 40 tuổi = lượt có X-quang 2D hoặc 3D, tuổi từ 40 | CT-BS | ☐ | ☐ | ☐ | |
| C6 | BR-17 | X-quang ngực thẳng: trên Report chọn **tất cả các khoa**, rồi lấy phần của khoa mình | BC 31/10 | ☐ | ☐ | ☐ | |
| C7 | BR-12 | Doanh thu SKTQ = số ca × giá SKTQ, không phụ thuộc BI-RADS (4A, 4B…); BI-RADS chỉ dùng đếm bệnh lý | PM/BA 03/12 | ☐ | ☐ | ☐ | |
| C8 | BR-12 | Dòng khu A trong bảng SKTQ chỉ để so sánh, không cộng vào doanh thu SKTQ | PM/BA 03/12 | ☐ | ☐ | ☐ | |

## D. Gói khám

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| D1 | §4 | Khoa có 4 gói cơ bản. Gói 1: khám + siêu âm · Gói 2: khám + siêu âm + X-quang · Gói 3: khám + siêu âm + MRI · Gói 4: khám + X-quang + MRI. (Trong công cụ gọi là SLUT 1–4; nhóm hiểu SLUT = sàng lọc ung thư, đề nghị khoa xác nhận tên gọi) | BC 30/10 | ☐ | ☐ | ☐ | |
| D2 | §4 | Số lẻ = số tra được − phần trong gói − SKTQ − CK khác − upsale. Công thức không trừ Gói 3, 4 | PM/BA 03/12 | ☐ | ☐ | ☐ | |
| D3 | §4 | Không có bước chọn gói: số khách từng gói nhập riêng mỗi gói một dòng | PM/BA 03/12 | ☐ | ☐ | ☐ | |
| D4 | §4 | **Khám vú** trừ Gói 1, 2; **Siêu âm 2 bên** trừ Gói 1, 2; **X-quang 3D** trừ Gói 2 (X-quang trong Gói 2 là 3D); **X-quang 2 bên** không trừ gói | MF; PM/BA 03/12 | ☐ | ☐ | ☐ | |

## E. Nội trú, xét nghiệm máu, lượt khám

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| E1 | BR-09 | Nội trú: DT = Tổng − (Dược + Vật tư), **không trừ giường**. Tính vào **tuần ra viện**; khách còn nằm viện chuyển sang tuần sau. Khoảng lọc 7:00 thứ Hai – 23:59 Chủ nhật | CT-BS; BC 02/11, 03/11 | ☐ | ☐ | ☐ | |
| E2 | BR-08 | XN máu: lấy tiền xét nghiệm theo giá chưa có BHXH; bill xem ở Payments, không có thì xem ở Charges; nhiều bill thì cộng | BC 31/10 | ☐ | ☐ | ☐ | |
| E3 | BR-10 | Dòng **Unpaid** trên Report vẫn được tính vào số lượng và doanh thu. Ca Unpaid của ngày cuối tuần: kiểm tra eForm khách đang trong lượt khám | BC 31/10; nhóm 18/11 | ☐ | ☐ | ☐ | |
| E4 | BR-11 | **Phiếu khám** không tính vào số liệu cận lâm sàng | BC 03/11 | ☐ | ☐ | ☐ | |
| E5 | BR-07 | Khách có **≥ 2 lượt khám** là tái khám, áp giá tái khám; đếm theo từng bác sĩ | BC 02/11, 16/11 | ☐ | ☐ | ☐ | |
| E6 | BR-07 | Tái khám = ≥ 2 lượt khám trong tuần đó, ở Nhóm A | PM/BA 03/12 | ☐ | ☐ | ☐ | |
| E7 | BR-15 | Chỉ định khác: bác sĩ tự nhập Tên bác sĩ, Ngày, Mã dịch vụ, Ngày làm, Tiền | BC 02/11 | ☐ | ☐ | ☐ | |
| E8 | BR-16 | Lượt khám: đếm cả có hẹn và không hẹn trên EMR; lọc *Hoàn thành khám*, rồi bỏ lọc để lấy cả lượt đến xem kết quả. Slide tái khám: tỷ lệ tái khám = tổng tái khám / tổng lượt khám | BC 02/11; CT-BS | ☐ | ☐ | ☐ | |
| E9 | BR-19 | Lịch làm báo cáo: phần lớn số liệu làm chiều thứ Bảy; hoàn thiện và dựng PPT thứ Hai; giao ban sáng thứ Ba | BC 02/11, 16/11 | ☐ | ☐ | ☐ | |
| E10 | BR-08 | XN máu có phần BHXH: tính theo giá chưa có BHXH | PM/BA 03/12 | ☐ | ☐ | ☐ | |

## F. Nguồn số liệu và đơn vị đếm

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| F1 | §5 | Report và OH ra số khác nhau vì **đếm khác đơn vị** (Report theo mã chỉ định; OH gồm cả chỉ định trong gói tổng quát), không phải vì một bên sai | BC 16/11 | ☐ | ☐ | ☐ | |
| F2 | ? | Mỗi bảng/slide dùng đơn vị nào: chỉ định, ca đã làm, lượt khám hay khách? | BC 02/11, 03/11 | | | | |
| F3 | ? | Với từng chỉ số, nguồn nào là nguồn chính thức (Report, OH hay máy), và chốt số lúc nào? | BC 02/11, 16/11 | | | | |

## G. Cách công cụ xử lý số (nhóm đặt trong công cụ, cần khoa xem)

| # | Mã | Nhóm ghi nhận | Nguồn | Đúng | Sửa | Không áp dụng | Ghi chú của khoa |
|---|---|---|---|:-:|:-:|:-:|---|
| G1 | CR-01 | Tiền mỗi dòng = đơn giá × số lượng, làm tròn từng dòng rồi mới cộng. Giá lẻ và giá trong từng gói tính riêng, không cộng giá cả gói với giá từng dịch vụ trong gói | Công cụ 28/11 | ☐ | ☐ | ☐ | |
| G2 | CR-02 | Dòng chưa biết giá hoặc chưa biết giảm giá thì **không tính là 0**, để riêng cho thư ký kiểm tra; dòng huỷ hoặc chưa hoàn thành không vào tổng | Công cụ 28/11 | ☐ | ☐ | ☐ | |
| G3 | CR-03 | Hai dòng cùng PID chỉ coi là cùng một khách khi cũng trùng họ tên và ngày sinh; nếu khác hoặc thiếu thì giữ riêng và báo để kiểm tra | Công cụ 28/11 | ☐ | ☐ | ☐ | |
| G4 | ? | Khoa có gặp trường hợp một khách có 2 PID, hoặc một PID có tên/ngày sinh khác nhau không? Khi đó thư ký xử lý thế nào? | BC 25/11, 26/11; công cụ 28/11 | | | | |
| G5 | CR-05 | Một dịch vụ có nhiều bác sĩ mà không ghi mỗi người bao nhiêu thì **không chia đều**, để ở dòng "Chưa phân bổ" cho thư ký điền | Công cụ 05/12 | ☐ | ☐ | ☐ | |
| G6 | CR-06 | Dịch vụ trong gói không tự tính là SKTQ; chỉ tính SKTQ khi khoa chỉ định hoặc mã nguồn ghi rõ, còn lại để "Chưa rõ nguồn" | Công cụ 05/12 | ☐ | ☐ | ☐ | |
| G7 | CR-07 | Tuần tính từ thứ Hai đến Chủ nhật theo ngày hoàn thành. Hai sheet của cùng một tuần không cộng hai lần | Công cụ 05/12 | ☐ | ☐ | ☐ | |
| G8 | CR-08 | Thư ký được nhập thêm một dịch vụ vào tuần chưa chốt (mã, tên, đơn giá, số lượng). Đơn giá chỉ áp cho dòng đó; số này cộng vào doanh thu và sản lượng của tuần | Công cụ 05/12 | ☐ | ☐ | ☐ | |
| G9 | CR-09 | Số đã có trong file (chỉ tiêu, bệnh lý, BI-RADS, tuổi, lượt khám) được dùng trước; số nhập tay không ghi đè số trong file | Công cụ 05/12 | ☐ | ☐ | ☐ | |

## Xác nhận

| | |
|---|---|
| Số dòng **Đúng** / **Sửa** / **Không áp dụng** / để trống | ___ / ___ / ___ / ___ |
| Phiên bản sau xác nhận | Danh mục quy tắc **v1**, hiệu lực từ ngày ___/___/2026 |
| Trưởng khoa (ký, ghi rõ họ tên) | |
| Ngày | |
| Đại diện nhóm TC-14 | |

Không dùng phiếu ký (03/12). Khi khoa đổi cách tính, nhóm cập nhật [BUSINESS_RULES.md](BUSINESS_RULES.md) và đưa bản cũ vào §7.
