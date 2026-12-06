# Data Dictionary — File nguồn và trường dữ liệu

> Status: v2.3 · 05/12/2026 · **v2.3:** thêm trường dịch vụ bổ sung (`source_kind`, `supplemental_entry`) và bảng chỉ số giao ban đọc từ file tuần theo code bản 05/12 (`38357f6`, MN 05/12); ghi chú màn hình 7 bảng ở §1.2 · Thêm §1.1 khung bảng số liệu tuần (BSL) và §1.2 mẫu giao ban 22 slide (GB chuẩn): chỉ ghi tên khối, tên cột, cách tính; không chép số liệu, mã khách, tên người, giá hay mã dịch vụ · Nguồn: T2 (trường cần giả lập), báo cáo ngày, và schema nhập của code bản 28/11 (`importSchema.mjs`, `ingestion.py`, `patientIdentity.mjs`; MN 28/11). Mọi dữ liệu trong repo là giả lập.

## 1. File đầu vào

Công cụ nhận **hai loại file Export**. Từ mỗi file chỉ lọc các cột cần cho báo cáo; các cột khác bỏ qua.

| # | File | Dùng cho | Cột cần lọc | Ghi chú | Nguồn |
|---|---|---|---|---|---|
| E1 | **Export từ OH** (theo máy ultrasound / Procedure, khoảng một tuần) | Tổng siêu âm; CV bác sĩ CĐHA; phép trừ SKTQ, gói | Ngày, mã/tên Procedure, bác sĩ thực hiện, trạng thái, **cột nhóm khách** (4 giá trị: tổng, SKTQ, OPD + IPD, pack OPD) | Cột nhóm khách có sẵn trong file, không phải tự tính. OH gồm cả chỉ định trong gói tổng quát | BC 02/11, 16/11 |
| E2 | **Export từ trang Report** (chi tiết chỉ định theo bệnh nhân) | Chỉ định lẻ, CV bác sĩ lâm sàng, chuyên khoa khác, chỉ định lẻ của khách SKTQ | Ngày, mã/tên dịch vụ, khoa chỉ định, bác sĩ chỉ định, số lượng, giá, Paid/Unpaid | Report đếm theo mã chỉ định | BC 31/10, 16/11 |

Số liệu **không có trong hai file trên** được nhập riêng, ghi ngày nhận và người gửi (FR-11):

| # | Số liệu | Ai cung cấp | Nguồn |
|---|---|---|---|
| M1 | File SKTQ khu B, khu C (BI-RADS, X-quang 2D/3D, X-quang ≥ 40 tuổi) → khối K8 | Bộ phận SKTQ | BC 31/10, 16/11; MF |
| M2 | Upsale → khối K5 | Hành chính | BC 16/11; MF |
| M3 | Chỉ định khác (Tên bác sĩ, Ngày, Mã dịch vụ, Ngày làm, Tiền) → khối K3 | Bác sĩ tự nhập | BC 02/11; MF |
| M4 | Nội trú (tổng doanh thu, dược, vật tư; ngày vào/ra viện) → khối K9; CT-03 không trừ giường | Thư ký tra bill | BC 31/10, 02/11; CT-BS |
| M5 | XN máu (tiền xét nghiệm, phần BHXH) → khối K4 | Thư ký tra bill | BC 31/10; MF |
| M6 | Chỉ tiêu tuần, TB tuần 6 tháng đầu năm (tổng và 5 nguồn) → khối K7 | Khoa | CT-BS |
| M7 | CK khác (X-quang 3D, 2D, siêu âm, MRI, MRI sàng lọc, khác) → khối K11 | Thư ký | CT-BS |
| M8 | Trực, sự cố, bệnh nhân theo dõi, đào tạo, lịch → khối K12–K14 | Khoa | MF |
| M9 | **Sổ siêu âm** (các phòng siêu âm khu A, khu B, khu C): mỗi lượt một dòng — Ngày thực hiện · Mã khách · Ngày sinh · Tuổi · Siêu âm 1 bên/2 bên · ĐHM · VM · Nhân vú · Nang vú · BI-RADS cao nhất · XQ 2D · XQ 3D · Bác sĩ thực hiện · Hành chính · Nguồn khách · Ghi chú. Dùng cho CT-11 – CT-14. Nhạy cảm **cao** | Phòng siêu âm | CT-BS |

### 1.1. Bảng số liệu tuần của khoa (BSL) — khung mẫu

Đây là khung bảng thư ký đang làm tay mỗi tuần. Sheet khung **"File mẫu"**; mỗi tuần chép thành một sheet đặt tên theo khoảng ngày thứ Hai–thứ Bảy. Đầu ra công cụ (Excel và PPT) theo đúng khung này. Mô tả dưới đây chỉ là cấu trúc, không có số liệu.

| # | Khối | Cột / dòng | Nhạy cảm | Lên slide (GB chuẩn) | Quy tắc |
|---|---|---|---|---|---|
| K1 | **Bảng dịch vụ** | STT · Mã dịch vụ · Dịch vụ · Số lượng · Giá tiền · Thành tiền (= SL × Giá) · một cột đếm cho mỗi **bác sĩ CĐHA** · một cột đếm cho mỗi **bác sĩ LS**. Dòng cố định theo nhóm: khám/tái khám; siêu âm (1 bên, 2 bên, 3D tự động, đàn hồi mô, vi mạch, phần mềm); X-quang (2D 1/2 bên, cắt lớp 3D 1/2 bên); MRI (thường, sàng lọc); thủ thuật; giải phẫu bệnh, hoá mô miễn dịch; chẩn đoán hình ảnh khác; **SLUT 1–4**; nhóm **"Khác"**. Dòng **Tổng** | Trung bình (tên bác sĩ ở tiêu đề cột) | 4, 6, 8, 9, 10 | BR-02, BR-06, BR-22, BR-23, §4 |
| K2 | Tình hình chung bác sĩ LS | Mỗi bác sĩ LS: SLUT, MRI, MRI sàng lọc, SA vi mạch, SA elasto, CEM | Trung bình | 6 | BR-22 |
| K3 | **Chỉ định khác** | Nhóm theo bác sĩ LS: Tên bác sĩ · Mã dịch vụ · Tên dịch vụ (có thể kèm mã khách, tiền) | **Cao** khi có mã khách | (ngoại trú) | BR-15 |
| K4 | **Xét nghiệm máu** | STT · Mã khách · Tiền | **Cao** | (ngoại trú) | BR-08 |
| K5 | **Upsale** | Dịch vụ · Số lượng · Giá tiền · Thành tiền; danh sách không cố định; dòng Tổng upsale | Thấp | 5 | BR-14 |
| K6 | Tổng | Tổng ngoại trú · Tổng nội trú · Tổng (công cụ tính theo CT-01, CT-03) | Thấp | 2 | BUSINESS_RULES §1, §10 |
| K7 | **Chỉ tiêu – Doanh thu thực đạt** | Cột: Chỉ tiêu · Doanh thu thực đạt · Ngoại trú · Nội trú · CK khác · SKTQ · Upsale. Dòng: TB/tuần 6 tháng đầu năm · tuần này · % so với 6 tháng; Chỉ tiêu; Tỷ lệ | Thấp | 1–3 | §1, BR-21 |
| K8 | **Siêu âm SKTQ** | Dòng theo khu (dòng khu A chỉ để so sánh, không cộng vào doanh thu SKTQ). Cột: Tổng siêu âm · Br 2 · Br 3 · Br 4 · Br 5 · Tổng XQ 2D · Tổng XQ 3D · XQ > 40 tuổi; dòng tiền SA, XQ 2D, XQ 3D × giá | Thấp | 4 | BR-12 |
| K9 | **Nội trú** | STT · Ngày vào viện · Mã khách/lượt · Tổng doanh thu · Dược · Vật tư · Thành tiền; dòng Tổng | **Cao** | 2–3 | BR-09 |
| K10 | **Số lượt khám bác sĩ LS** | Mỗi bác sĩ LS: số lượt, số ngày làm việc | Trung bình | 7 | BR-07, BR-16 |
| K11 | **CK khác** | X-quang 3D · X-quang 2D · Siêu âm · MRI · MRI sàng lọc · Khác × Số lượng · Giá · Thành tiền; dòng Tổng | Thấp | 3, 8 | BR-20 |
| K12 | Trực nội trú | Ngày trực · Ca trực · Bác sĩ · ĐD/KTV | Trung bình (tên nhân viên) | 11 | nhập tay |
| K13 | Sự cố · Bệnh nhân theo dõi · Đào tạo | Chữ tự do | **Cao** (có thể có thông tin ca bệnh) | 12–18 | nhập tay |
| K14 | Lịch làm việc tuần · Lịch trực trưa · Lịch khám SKTQ | Bảng chữ | Trung bình | 19–21 | nhập tay |
| K15 | Link hệ thống nội bộ | — | Nội bộ | — | không chép vào tài liệu hay repo |

**Lưu ý khi đọc file (FR-01, FR-16):** vị trí cột và dòng **không cố định** giữa các sheet tuần (có sheet thiếu cột Mã dịch vụ, có sheet thêm nhiều cột): tìm khối và cột theo **chữ tiêu đề**, không theo toạ độ ô. Ô Số lượng có thể là công thức trừ gói, ô tiền có thể là phép cộng nhiều bill: đọc giá trị đã tính, giữ công thức để truy vết. Số lượng trống = 0.

### 1.2. Mẫu giao ban 22 slide (GB chuẩn)

| Slide | Tiêu đề | Nội dung | Từ khối | Loại |
|---|---|---|---|---|
| 1 | Bìa | "Giao ban" + năm; khoảng ngày | kỳ báo cáo | Tự động |
| 2 | Doanh thu | Biểu đồ Chỉ tiêu · TB tuần (H1) · Doanh thu; % so với chỉ tiêu, % so với TB 6 tháng | K6, K7 | Tự động |
| 3 | Doanh thu | Biểu đồ 5 nguồn Ngoại trú · Nội trú · CK khác · SKTQ · UpSale: TB tuần (H1), Thực đạt, Tỷ lệ | K7 | Tự động |
| 4 | Tình hình chung | Số lượt siêu âm, X-quang; tròn: bệnh lý / BR4 / BR5; tròn: XQ ≥ 40 / < 40 tuổi | sổ siêu âm (M9), K8 | Tự động |
| 5 | UpSale | Thẻ bệnh lý, thẻ khám chuyên khoa; bảng X-Quang · SÂ · MRI · FNA | K5 | Tự động |
| 6 | Bác sĩ lâm sàng | Bác sĩ LS × SLUT · MRI · MRI sàng lọc · SA VM · SA Elasto · CEM | K1, K2 | Tự động |
| 7 | Tái khám | Bác sĩ LS × Ngày làm việc · Lượt khám · Tái khám; tổng lượt, tỷ lệ tái khám | K10 | Tự động |
| 8 | Cận lâm sàng | Nguồn (PK Nhóm A · CK khác · SKTQ + Upsale) × 12 cột SA/XQ/CEM/MRI/Khác | K1, K8, K11 | Tự động |
| 9 | Phẫu thuật can thiệp | 11 loại thủ thuật; tổng chỉ định | K1 | Tự động |
| 10 | Công việc BS CĐHA | Bác sĩ CĐHA × Siêu âm · X-Quang · MRI · Can thiệp (chỉ định) | K1 | Tự động |
| 11 | Trực nội trú | Ngày trực · Ca trực · Bác sĩ · ĐD/KTV | K12 | Nhập tay |
| 12–16 | Bệnh nhân theo dõi / phẫu thuật | Slide ca bệnh | K13 | **Nhập tay; công cụ không tự điền họ tên, mã khách** |
| 17 | Sự cố | Chữ tự do | K13 | Nhập tay |
| 18 | Đào tạo | Ngày · Tên bài · Người báo cáo/hướng dẫn · Tham gia | K13 | Nhập tay |
| 19 | Lịch làm việc tuần | Vị trí × Bác sĩ · ĐD/KTV · Hành chính | K14 | Nhập tay |
| 20 | Lịch trực trưa | Bộ phận × T2–T6 | K14 | Nhập tay |
| 21 | Lịch khám SKTQ (tháng) | Theo khu | K14 | Nhập tay |
| 22 | Việc cần làm | Chữ tự do | — | Nhập tay |

**Đối chiếu ghi chép thư ký (TK 03/12).** Thư ký mô tả 7 phần số liệu, khớp slide 2–4 và 6–10 ở trên và khớp CT-BS, không mâu thuẫn. Ba điểm mới: (1) slide doanh thu còn so với **chỉ tiêu bệnh viện giao cho khoa**, tức chỉ tiêu ở BR-21; (2) slide 5 UpSale không có trong ghi chép nhưng thư ký thấy nên có, giữ slide 5; (3) slide 9 hiện do bác sĩ tự đếm số ca, thư ký điền tay; thư ký muốn gắn sẵn công thức để tự cập nhật (BR-25, US-R8 AC5).

**Màn hình 7 bảng (code 05/12).** Code dựng 7 bảng trên màn hình theo 7 phần thư ký ghi. Bảng 4, 5, 6, 7 còn khác mẫu ở trên (thiếu cột ngày làm việc, thiếu cột Khác, tổng thủ thuật không gồm PHCN, bảng 7 theo dịch vụ thay vì bác sĩ CĐHA): [GAP_ANALYSIS.md §10.2](GAP_ANALYSIS.md). Bảng trên giữ nguyên là mẫu chuẩn.

**Chỉ số đọc từ file tuần (code 05/12).** Khi nhập file tuần, code tìm thêm các ô có nhãn: chỉ tiêu (áp dụng cho kỳ), doanh thu tham chiếu hoặc TB tuần 6 tháng đầu năm, bệnh lý siêu âm, BI-RADS 4, BI-RADS 5 hoặc "Br ≥ 5", khách X-quang trên 40 tuổi hoặc "XQ ≥ 40t", và bảng bác sĩ có lượt khám, tái khám, số ngày. Số tìm được lưu thành bảng tham chiếu "Chỉ số bổ sung giao ban", kèm file, sheet, dòng nguồn. Nhãn có dấu ≥ được giữ đúng ngưỡng của nguồn ([BUSINESS_RULES.md CR-09](BUSINESS_RULES.md)).

Công thức cho slide 1–10: [BUSINESS_RULES.md §10](BUSINESS_RULES.md).

### Bộ dữ liệu giả lập hiện có

| File | Nội dung | Nguồn |
|---|---|---|
| `DATA_KHOAVU_GIALAP_SO_LIEU.xlsx` | 2.700 dòng chỉ định, 87 dịch vụ; 9 sheet (CANONICAL, DANH_MUC_DV, RAW_NGUON, GIAO_DICH, GOI_PHAN_BO, NHAN_CHUAN, MAU_MAPPING, BAO_CAO_DV, THAM_CHIEU_TUAN). Mã khách, mã dịch vụ, giá đều giả lập | GATE1; `data_gialap/` |
| `CHI_DINH_LIEN_KHOA.csv`, `KET_QUA_TRA_VE_KHOA_VU.csv`, `KET_LUAN_BENH_AN_KHOA_VU.csv` | Dữ liệu giả lập ngày 30/10: chỉ định liên khoa, kết quả trả về, kết luận | `data_gialap/` |
| `ket-qua.csv` | Kết quả kiểm thử speech: 486 đoạn giọng máy, câu chuẩn, bản nhận dạng, số từ sai, từ khoá bị mất (bên vú, phủ định…) | KQ 15/11 |
| Bảng giá công khai (T1/2026) | Lưu ngoài repo; code hiện **chưa dùng**. Repo cũ từng dùng bảng giá công khai làm giá giả lập (GĐ-04) | Tài liệu nội bộ của nhóm |

## 2. Trường chuẩn hoá (lớp Nhập)

Mỗi dòng là một lượt dịch vụ. Tên trường theo code hiện tại.

| Trường | Kiểu | Ý nghĩa | Bắt buộc | Nhạy cảm | Ghi chú |
|---|---|---|---|---|---|
| `order_id` | chuỗi | Mã chỉ định (khoá dòng) | Có | Thấp | |
| `his_order_id` | chuỗi | Mã chỉ định trên HIS | Không | Thấp | |
| `visit_id` | chuỗi | Mã lượt khám | Có | Trung bình | Đếm lượt |
| `patient_id` | chuỗi | PID | Có | **Cao** | Chỉ dùng làm khoá; giả lập bằng mã ngẫu nhiên; không đưa lên slide |
| `patient_name` | chuỗi | Họ tên người bệnh | Không | **Cao** | Thêm 28/11. Nhận cột "Họ tên", "Họ và tên", "Tên bệnh nhân". So khớp giữ dấu, không bỏ dấu để gộp tên gần giống. Dùng để kiểm tra PID (BUSINESS_RULES CR-03), không dùng để huấn luyện AI |
| `patient_dob` | ngày | Ngày sinh đầy đủ | Không | **Cao** | Thêm 28/11. Nhận "Ngày sinh", "Ngày tháng năm sinh"; dạng dd/mm/yyyy hoặc yyyy-mm-dd. Năm sinh đơn lẻ không thay ngày sinh |
| `patient_age` | số | Tuổi tại ngày chỉ định | Không | Trung bình | Thêm 28/11. Số nguyên 0–130; phải khớp ngày sinh, nếu không thì cảnh báo |
| `service_code`, `service_name` | chuỗi | Dịch vụ | Có | Thấp | `service_code` đối chiếu danh mục dịch vụ vú (BR-02, [BREAST_SERVICES.md](BREAST_SERVICES.md)); chữ "vú" trong tên chỉ để gợi ý |
| `ordering_dept`, `performing_dept` | chuỗi | Khoa chỉ định, khoa thực hiện | Có | Thấp | Code phân loại theo cặp này |
| `ordering_doctor_id/_name`, `performing_doctor_id/_name` | chuỗi | Bác sĩ chỉ định, thực hiện | Không | Trung bình | Cần cho BR-03 (IVF), CV bác sĩ |
| `ordered_at`, `completed_at`, `result_returned_at` | ngày giờ | Mốc chỉ định, hoàn thành, trả kết quả | `completed_at` có | Thấp | DN12: tách ngày chỉ định/hoàn thành |
| `business_date` | ngày | Ngày gán kỳ báo cáo | Có | Thấp | Quy ước điểm cắt: BR-19 |
| `status` | mã | Trạng thái (vd. `HOANTHANH`) | Có | Thấp | Chỉ dòng hoàn thành vào doanh thu |
| `price_mode` | mã | `MUALE`, `TRONGGOI`, `THEMNGOAIGOI` | Có | Thấp | |
| `package_id`, `package_name` | chuỗi | Gói | Khi trong gói | Thấp | Ánh xạ SKTQ, SLUT 1–4 (code 28/11 có SLUT 1–2; 05/12 bảng tra giá có thêm tên SLUT 3–4, chưa đối chiếu phần trừ gói) |
| `patient_group` | mã | Nhóm khách theo cột OH: tổng, SKTQ, OPD + IPD, pack OPD | E1 | Thấp | Cần thêm vào code (BR-06) |
| `completed_qty` | số | Số lượng đã làm | Có | Thấp | |
| `unit_price_vnd` | số | Đơn giá | Có | Thấp | Giá giả lập, chờ khoa xác nhận |
| `gross_order_vnd`, `completed_gross_vnd` | số | Giá trị trước giảm (chỉ định / thực hiện) | Có | Thấp | Hai góc nhìn, không cộng với nhau |
| `discount_vnd`, `package_allocation_vnd`, `completed_net_vnd` | số | Giảm giá, phân bổ gói, sau giảm | Không | Thấp | |
| `material_cost_vnd`, `drug_cost_vnd` | số | Chi phí trừ (nội trú) | Nội trú | Thấp | Còn thiếu giường, VTTH thường/y tế tách riêng |
| `encounter_type` | mã | `NOITRU` / ngoại trú | Nội trú | Thấp | Không suy nội trú từ khoa chỉ định |
| `in_snapshot` | 0/1 | Dòng thuộc snapshot đã chốt | Hệ thống | — | |
| `sheet_name`, `ingested_at` | — | Truy vết nguồn | Hệ thống | — | |
| `source_kind` | mã | `SUPPLEMENTAL` = dòng do người dùng bổ sung trong tuần (PRD F21) | Hệ thống | Thấp | Thêm 05/12. Mã khách và mã lượt của dòng này là mã tổng hợp tuần, không phải người bệnh thật; giá sau giảm để trống (chưa biết) |
| `supplemental_entry` | đối tượng | Nội dung lần bổ sung: mã, tên, đơn giá, số lượng, khoa chỉ định/thực hiện, file/sheet, tuần | Hệ thống | Thấp | Thêm 05/12. Dùng để kiểm tra lại và chặn lưu trùng ([BUSINESS_RULES.md CR-08](BUSINESS_RULES.md)) |

### Trường cần bổ sung theo báo cáo

| Trường đề xuất | Lý do | Nguồn |
|---|---|---|
| `payment_status` (Paid/Unpaid) | BR-10: Unpaid vẫn tính vào số lượng và doanh thu; lý do Report và OH lệch | BC 31/10, 02/11; PM/BA 18/11 |
| `is_revisit` (tái khám) | BR-07, giá khác | BC 02/11 |
| `patient_source` (PK Nhóm A / chuyên khoa khác / SKTQ) | Slide CLS khu A, chuyên khoa khác | BC 02/11 |
| `performing_location` (khu A / khu B / khu C) | SKTQ, chuyên khoa khác = Tổng − (khu A + SKTQ) | BC 16/11 |
| `is_vip` | Xử lý ca bác sĩ khoa khác khám | BC 02/11 |
| `admit_at`, `discharge_at` | Nội trú tính tuần ra viện | BC 02/11 |
| `upsale_origin_service` | Upsale phát sinh từ siêu âm (X-quang ≥ 40 tuổi) | BC 12/11, 16/11 |
| `slide_group` (danh mục) | Ghép mã → nhóm slide BSLS, phẫu thuật–can thiệp | BC 02/11 |
| `count_unit` (danh mục) | Chỉ định / ca / lượt / khách | BC 02/11, 03/11 |

## 3. Dữ liệu speech

| Dữ liệu | Lưu ở đâu | Nhạy cảm | Ghi chú |
|---|---|---|---|
| Âm thanh | Chỉ trong RAM khi nhận dạng | **Cao** | Không ghi đĩa; mất khi đóng tab nếu chưa chép |
| Định danh ca (PID, mã lượt, mã chỉ định, bác sĩ) | IndexedDB trình duyệt | **Cao** | Không đồng bộ, không phân quyền |
| Bản chép, lời nhận dạng gốc | IndexedDB | **Cao** (dữ liệu sức khoẻ) | NĐ 13/2023/NĐ-CP |
| Mốc giờ (bắt đầu, soát, hoàn thành, kiểm tra) | IndexedDB | Thấp | Theo đồng hồ máy |
| Bộ dữ liệu giả: văn bản mẫu kết quả | Repo (`speech-training/`) | Thấp | Sinh từ cấu trúc quan sát, giá trị ngẫu nhiên, không có ca thật |
| Bộ dữ liệu giả: bản thu giọng người thân | Ngoài Git, lưu máy nhóm | Trung bình (giọng nói là dữ liệu cá nhân) | Có giấy đồng ý; không công khai: [SPEECH_DATASET_PLAN.md](SPEECH_DATASET_PLAN.md) |

## 3a. Nơi lưu dữ liệu dashboard

| Dữ liệu | Lưu ở đâu | Nhạy cảm | Ghi chú |
|---|---|---|---|
| Nguồn nhập, cấu hình, bản chốt, tài khoản, nhật ký | SQLite trên máy chạy backend | **Cao** | Chế độ có đăng nhập |
| Kho dữ liệu khi chạy không có backend | Bộ nhớ trình duyệt (IndexedDB), từ 26/11 | **Cao** | Chỉ trên máy và trình duyệt đó |
| Ghi chú định danh (PID trùng, đã xem xét) | Cấu hình và lịch sử của kho | **Cao** | Thêm 28/11; ghi chú không tự gộp hay xoá dòng |
| Tệp sao lưu một chạm | Tệp JSON người dùng tải về | **Cao** | Thêm 26/11. Chứa toàn bộ kho kể cả PID, họ tên, ngày sinh; không mã hoá ([RISK_ANALYSIS.md R20](RISK_ANALYSIS.md)) |

## 4. Quy tắc bảo mật dữ liệu

- Theo quy định chương trình: giai đoạn này chỉ dùng dữ liệu giả lập hoặc công khai.
- Bệnh hiếm, nhóm rất nhỏ có thể làm lộ danh tính: gộp hoặc ẩn nhóm dưới 5 ca khi báo cáo ra ngoài khoa (BC 30/10).
- Tệp sao lưu chứa dữ liệu định danh: giai đoạn này chỉ tạo từ dữ liệu giả lập; không đưa vào Git, không gửi ra ngoài máy nhóm.
- Bộ dữ liệu huấn luyện AI phân loại chỉ dùng tên dịch vụ và nhãn; không dùng PID, họ tên, ngày sinh, số tiền (MN 28/11).
- Repo **không** chứa file hay số liệu của khoa, kể cả ảnh chụp, tên file, đường dẫn, mã dịch vụ hay tên nhân viên. Repo chỉ ghi cấu trúc §1.1–§1.2 và công thức BUSINESS_RULES §10; kiểm thử dùng dữ liệu giả lập tạo mới cùng cấu trúc.
- Khối có mã khách (K3, K4, K9, sổ siêu âm M9) và slide ca bệnh 12–16: công cụ chỉ dùng mã khách làm khoá trong máy; không đưa mã khách, họ tên lên slide tự sinh.
