# Dashboard Doanh Thu & Vú Voice · Khoa Vú

Ứng dụng quản lý doanh thu, đối soát và báo cáo giao ban, tích hợp Vú Voice để ghi và kiểm tra kết quả siêu âm. Dashboard chạy trên máy hiện tại tại `http://127.0.0.1:4180/`; nhận dạng giọng nói local không yêu cầu GPU.

## Cập nhật ngày 06/12/2026

Bản cập nhật được đồng bộ vào `main` của ba kho bên dưới sau khi kiểm thử. Nhánh `codex/anonymize-project-labels-20261205` giữ lịch sử chuẩn bị bản cập nhật để đối chiếu.

| Phần | Thay đổi |
|---|---|
| Thông báo | Chuông góc phải có số chưa đọc. Bấm từng mục để mở phần cập nhật; chỉ mục mở thành công được đánh dấu đã đọc cho tài khoản hiện tại |
| Báo cáo và siêu âm | Báo thay đổi dữ liệu, gửi duyệt, duyệt, trả lại báo cáo, đối soát và thiết bị báo lưu hoặc soát ca |
| Bảo vệ truy cập | Kiểm tra Host, origin và CSRF; giới hạn tài nguyên được tải; chặn phản hồi cũ đi qua phiên đăng nhập mới |
| Vú Voice | Chỉ nhận dạng bằng PhoWhisper local hoặc nhập tay. Đã gỡ nhánh cloud và mã cache giao diện cũ |
| Dashboard | Bỏ khối doanh thu nhóm bị lặp; giữ bảng và biểu đồ tuần, hai phần dữ liệu độc lập và bộ xuất slide hiện có |

Kiểm thử bản code trước khi đồng bộ đạt **333 test Node và 125 test Python**; build và kiểm tra ranh giới phụ thuộc đạt. Đây là kết quả chạy cục bộ ngày 06/12/2026, không thay cho trạng thái CI GitHub của từng nhánh.

Dashboard có hai phần dữ liệu độc lập. Phần 1 hiển thị bảy bảng giao ban, doanh thu theo khoa/dịch vụ và sản lượng tuần. Phần 2 hiển thị ngay số liệu trong kỳ, biểu đồ so sánh và bảng tổng hợp khi chuyển sang. Người có quyền nhập có thể bổ sung dịch vụ vào tuần đang xem.

Chuông **Thông báo** ở góc phải hiển thị số chưa đọc. Bấm chuông để xem các thay đổi dữ liệu, trạng thái gửi duyệt/duyệt/trả lại báo cáo, đối soát và thông tin lưu/kiểm tra ca siêu âm từ thiết bị. Thông báo tài khoản và quyền chỉ hiện với quản trị viên. Nội dung không chứa tên bệnh nhân, PID, mã lượt hoặc dữ liệu ca.

Bấm từng thông báo để mở phần cập nhật tương ứng: số liệu, đối soát, báo cáo, lịch sử hoặc danh sách kết quả siêu âm. Ứng dụng tải dữ liệu hiện tại và hiển thị thời điểm thông báo; thông báo cũ không chứa bản so sánh trước/sau. Thông báo tài khoản mở nội dung chung. Ca siêu âm vẫn chỉ có trên trình duyệt và thiết bị đã lưu ca. Nếu đang ghi âm hoặc còn công việc chưa lưu, ứng dụng giữ nguyên trang. Chỉ thông báo mở thành công được đánh dấu đã đọc; các thông báo khác giữ nguyên.

Danh sách tự cập nhật khi ứng dụng đang mở. **Đánh dấu đã đọc** chỉ áp dụng cho tài khoản hiện tại và mốc thông báo đã mở; thông báo mới đến vẫn chưa đọc. Nếu thông báo từ thiết bị chưa gửi được, chuông hiển thị dấu chờ và cho thử lại. Kết quả ca đã lưu vẫn được giữ. Hàng chờ chỉ có metadata sự kiện; khi trình duyệt không lưu được hàng chờ, phần chờ trong bộ nhớ có thể mất nếu đóng tab trước khi gửi thành công.

Tên hiển thị sản phẩm giữ **Dashboard Khoa Vú**, kể cả tên tab và điều hướng. Tổ chức, khoa, khu vực trong dữ liệu mặc định dùng nhãn mẫu; bác sĩ và kỹ thuật viên dùng biệt danh số như Một, Hai, Ba. Tên sản phẩm không thay đổi các khóa lưu trữ trung lập hoặc khôi phục danh tính đã loại khỏi dữ liệu mẫu.

## Tài liệu dự án

README hướng dẫn cài đặt, vận hành và kiểm chứng. Tra cứu bối cảnh và quy trình tại các tài liệu sau:

| Tài liệu | Nội dung và chủ sở hữu |
|---|---|
| [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | Bối cảnh, phạm vi và tiêu chí nghiệm thu. BA sở hữu; bản khởi tạo cần BA rà soát |
| [Bộ tài liệu BA](deliverables/README.md) | Nghiên cứu thực địa, quy tắc nghiệp vụ, PRD, user story và kế hoạch nghiệm thu |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Kiến trúc hiện hành, ranh giới phụ thuộc và điểm đọc code. Phụ trách kỹ thuật sở hữu |
| [GLOSSARY.md](GLOSSARY.md) | Thuật ngữ miền nghiệp vụ. BA sở hữu |
| [AGENTS.md](AGENTS.md) | Bản đồ điều phối và quy tắc bắt buộc cho agent |
| [Quy trình làm việc](docs/agent-workflow.md) | Yêu cầu test, CI, PR và bàn giao theo từng lần agent chạy |
| [Kiểm soát context](docs/agent-context.md) | Ngưỡng 50%, cấu hình Codex, cách duyệt hook và giới hạn cưỡng chế |

Agent đọc `AI_HANDOFF.md` cục bộ trước khi làm việc, rồi đọc `AGENTS.md` và tài liệu liên quan. File bàn giao được cập nhật sau mỗi lần chạy, kể cả chỉ đọc hoặc không commit; file này không được đưa lên Git.

Ba kho GitHub của dự án:

| Remote | Kho |
|---|---|
| `origin` | [nan-bi/VMTC-KHOA-VU](https://github.com/nan-bi/VMTC-KHOA-VU) |
| `tc14` | [prototype-workspace-2026/TC-14](https://github.com/prototype-workspace-2026/TC-14) |
| `demo` | [nan-bi/demo-khoa-vu](https://github.com/nan-bi/demo-khoa-vu) |

Ba kho nhận cùng bản code và README. Khi hợp nhất, giữ các cập nhật tài liệu riêng đã có trên `main`; không ghi đè lịch sử của từng kho. Remote được cấu hình riêng trong mỗi bản clone; chỉ đồng bộ khi người dùng yêu cầu.

---

## Phần I · Dành cho Cán bộ Vận hành & Bác sĩ tại Khoa

### 1. Cài đặt & Khởi chạy nhanh trên Windows

Yêu cầu máy trạm: **Windows 10/11**, RAM từ `4 GB`, **Node.js >= 22**, **Python 3.12+**, trình duyệt **Chrome** hoặc **Edge**.

```powershell
$repositoryUrl = 'https://github.com/prototype-workspace-2026/TC-14.git'
git clone --branch main $repositoryUrl dashboard-khoa-vu
cd dashboard-khoa-vu

# 1. Cài đặt thư viện giao diện & động cơ dữ liệu Python (Excel / PPTX / OCR)
.\CAI-DAT.cmd
.\CAI-DAT-DU-LIEU-PYTHON.cmd
npm run build

# 2. Tạo tài khoản đăng nhập nội bộ lần đầu
.\TAO-TAI-KHOAN.cmd

# 3. Khởi chạy toàn bộ Dashboard + Vú Voice trên 1 trang duy nhất
.\CHAY-DASHBOARD-SPEECH.cmd
```

Mở trình duyệt tại **`http://127.0.0.1:4180/`**:
- Toàn bộ **Tổng quan doanh thu**, **Chi tiết & Đối soát**, **Báo cáo Giao ban**, **Quy tắc & Danh mục** và **Đọc kết quả siêu âm (Vú Voice)** đều nằm chung trên cùng một trang web này — không cần mở thêm cổng phụ.
- Để clone từ một trong hai kho nan-bi, thay `$repositoryUrl` bằng `https://github.com/nan-bi/VMTC-KHOA-VU.git` hoặc `https://github.com/nan-bi/demo-khoa-vu.git` trước khi chạy lệnh clone.
- Để nhận dạng bằng **PhoWhisper INT8 CPU** trên máy trạm, chạy `.\CAI-DAT-SPEECH.cmd` để cài phụ thuộc và tải model, rồi khởi động lại dashboard. Bước cài đặt cần mạng; nhận dạng local dùng model đã tải.
- Nếu chưa cài model hoặc đặt `DISABLE_LOCAL_AI=1`, trình khởi chạy chỉ bật dashboard. Vú Voice cho nhập bản chép bằng tay; nhận dạng và đọc lại qua cloud đã bị khóa, không tự chuyển dịch vụ.

### 2. Nguyên tắc tính toán & Chống cộng dồn sai lệch

1. **Tách biệt 2 phân vùng nghiệp vụ độc lập (*Dual-Stream*):**
   - **Phần 1 — Kho Chi tiết Dịch vụ:** Đọc bảng số liệu dịch vụ tuần, xuất dữ liệu HIS (`.xlsx`, `.xls`, `.csv`) hoặc ảnh chụp bảng số liệu qua **Windows Media OCR Local** (`.png`, `.jpg`, `.bmp`, `.webp`, không cần GPU).
   - **Phần 2 — Kho Quản trị Nguồn Doanh thu (`datakhoa`):** Đọc bảng tổng hợp 5 nguồn thu & chỉ tiêu tăng trưởng toàn khoa theo kỳ, tách rời hoàn toàn với Phần 1.
2. **Mỗi file tải lên là một bản độc lập (*Source File Version*):**
   - Hai file Excel khác nhau được lưu thành 2 bản riêng biệt, có thể chuyển đổi hoặc xóa từng file cũ bất kỳ lúc nào mà **tuyệt đối không cộng dồn chồng chéo** sang file khác.
3. **Đọc đa Sheet theo Giai đoạn Tuần & Gộp Tháng có kiểm soát (*Weekly Sheet & Monthly Roll-Up*):**
   - Khi 1 file Excel có nhiều sheet tuần (ví dụ `19-24 Oct`, `26-31 Oct`, `02-07 Nov`, `16-21 Nov`), thanh **Sheet giai đoạn tuần** cho phép xem và **bảng so sánh song song** các sheet để nhận biết ngay tuần hiện tại đang làm.
   - **Chế độ `Giai đoạn tuần`:** Chỉ tính riêng đúng 1 sheet tuần đang chọn, **không cộng dồn tổng doanh thu giữa các tuần**.
   - **Chế độ `Theo tháng`:** Cộng gộp các sheet tuần không trùng kỳ trong tháng thành **1 tổng doanh thu tháng**. Nếu phát hiện 2 sheet rơi vào cùng 1 tuần trong tháng, hệ thống tự động tạm dừng cộng cặp trùng đó và hiển thị hộp chọn để bác sĩ/nhân viên chỉ định bản chuẩn (chống cộng đôi).
4. **Xử lý dịch vụ thiếu, dịch vụ thêm mới & dịch vụ trùng (*Service Calculation Memory & Quarantine*):**
   - **Dịch vụ không được nhắc tới / thiếu cột tổng trên sheet mới:** Quy về số lượng bằng **`0` (`không có`)** — tuyệt đối không tự suy diễn hay kéo số từ tuần khác sang.
   - **Dịch vụ mới thêm vào từng sheet đúng định dạng:** Hệ thống tự nhận diện là dịch vụ mới phát sinh, áp đơn giá trên dòng (hoặc bộ nhớ đơn giá chuẩn đã lưu từ các file mẫu trước đó tại `shared/data/serviceCalculationMemory.json` & `fixedSheetServices.json`) để tính tiền cộng thêm vào sheet và ghi nhớ vào danh mục.
   - **Dịch vụ bị trùng trong cùng 1 sheet / 1 bản:** Tuyệt đối **không cộng dồn** và không tự xóa âm thầm — toàn bộ các dòng trùng được cách ly vào mục **Đối soát dữ liệu** để bác sĩ/nhân viên kiểm tra nguồn và xác nhận.
5. **Đổi kỳ hoặc dữ liệu:** Khi đổi tuần, file hoặc cấu hình giá, dashboard chờ kết quả tương ứng rồi mới hiện bảng số liệu. Không dùng kết quả tuần cũ cho tuần mới và không cho chốt khi đang tính hoặc có lỗi tính toán.

### 3. Biểu đồ và xuất báo cáo giao ban

Tại **Tổng quan** và **Chi tiết số liệu** của Phần 1, bảy bảng trong khối **Số liệu giao ban theo từng bảng** hiển thị liên tiếp, không cần chọn từng bảng:

| Bảng | Nội dung |
|---|---|
| 1 | Doanh thu tổng, chỉ tiêu và doanh thu tham chiếu |
| 2 | Tổng siêu âm, X-quang và các chỉ số có căn cứ nguồn |
| 3 | Chỉ định chuyên sâu theo từng bác sĩ lâm sàng |
| 4 | Lượt khám và tái khám của từng bác sĩ |
| 5 | Cận lâm sàng theo nguồn |
| 6 | Phẫu thuật và can thiệp |
| 7 | Số lượng và doanh thu theo dịch vụ chẩn đoán hình ảnh/can thiệp |

Các chỉ số ưu tiên dữ liệu trong file đúng sheet và kỳ. Số nguồn bằng 0 được giữ nguyên. Chỉ phần thiếu hoặc chưa thống nhất mới cho nhập bổ sung; không hỏi bổ sung lại phần đã có. Bảng khám không tự gộp các bác sĩ hoặc chia đều số lượng khi thiếu phân bổ. Bảng 7 trình bày theo dịch vụ, không chia theo bác sĩ CĐHA.

Tại **Tổng quan**, doanh thu theo khoa và doanh thu theo dịch vụ mỗi phần có một biểu đồ và một bảng. Khối **Sản lượng theo tuần và dịch vụ tổng theo tuần** giữ biểu đồ cột tổng sản lượng các tuần cùng bảng dịch vụ/tuần. Không hiển thị lại biểu đồ so sánh riêng từng dịch vụ qua các tuần.

Khi chuyển sang **Phần 2 · Quản trị khoa**, số liệu trong kỳ và các biểu đồ so sánh hiện sẵn. Có thể xem theo tuần/kỳ, gộp tháng hoặc kỳ trên lịch. Nếu file có chi tiết dịch vụ thì hiển thị dịch vụ; nếu chỉ có tổng hợp năm nguồn thu thì hiển thị bảng nguồn thu, không suy thành số lượng dịch vụ.

Xem [hướng dẫn bảng giao ban và giới hạn dữ liệu](docs/36-BANG-GIAO-BAN.md) và [cách xem doanh thu theo khoa/dịch vụ](docs/35-DOANH-THU-CAC-KHOA.md).

#### Bổ sung dịch vụ vào tuần đang xem

1. Chọn đúng file, sheet và một tuần tại Phần 1.
2. Chọn **Bổ sung dịch vụ** ở đầu khối bảy bảng hoặc trong lựa chọn nhập bổ sung của ô còn thiếu.
3. Nhập mã dịch vụ, tên dịch vụ, đơn giá VND và số lượng. Kiểm tra khoa chỉ định, khoa thực hiện và thành tiền xem trước.
4. Chọn **Lưu và cập nhật số liệu**. Dòng bổ sung được cộng vào doanh thu trước giảm và sản lượng của đúng tuần, có lịch sử để đối soát.

Chọn mã đã có để điền thông tin danh mục. Mã mới được thêm vào nhóm **Dịch vụ khác**. Đơn giá bổ sung áp dụng riêng cho dòng vừa nhập; giá các dòng cũ giữ nguyên. Hệ thống chặn lưu lặp và chặn lưu khi dữ liệu đã đổi. Nếu nguồn đang chốt, dùng **Mở lại nhập liệu** trước khi bổ sung. Thao tác này lưu nguyên báo cáo hiện tại vào lịch sử rồi mở vùng làm việc.

Dòng bổ sung là số tổng hợp tuần. Giá trị sau giảm giữ chưa biết khi chưa có dữ liệu; dòng này không tự trở thành hồ sơ người bệnh hoặc số liệu hoàn thành từng ngày.

Bộ slide giao ban hiện có được giữ nguyên:

- Tại mục **Báo cáo giao ban**, hệ thống dựng sẵn **mẫu giao ban chuẩn 22 mục** (Doanh thu 4 nguồn so với Chỉ tiêu năm & TB 6 tháng đầu năm, Cơ cấu dịch vụ, Siêu âm/X-Quang/MRI, UpSale, Ma trận BS Lâm sàng, Tái khám, Cận lâm sàng theo nguồn, Thủ thuật can thiệp `VAE/VABB/FNA/CNB/CAS`, Công việc BS CĐHA, Trực nội trú, Bệnh nhân theo dõi, Sự cố, Đào tạo, Lịch làm việc & Lịch trực trưa).
- Trước khi xuất **PowerPoint (`.pptx`)**, **Excel 6 sheet không công thức (`.xlsx`)** hoặc **In PDF**, hộp thoại xác nhận cho phép điền/kiểm tra lại **Chỉ tiêu Năm** (tự chia 52 tuần) và **Doanh thu thực đạt** để tính tỷ lệ đạt chỉ tiêu.

### 4. Đọc kết quả siêu âm — Vú Voice tích hợp sẵn

- Nằm trực tiếp tại mục **Đọc kết quả siêu âm** trên `http://127.0.0.1:4180/`:
  - Đầy đủ quy trình **01 Thông tin ca → 02 Bắt đầu thu & chép lời đọc → 03 Soát 4 điểm cốt lõi (bên vú · số đo/đơn vị · phủ định · BI-RADS) & Lưu kết quả**, kèm tab **Kết quả trên thiết bị**, khôi phục bản nháp tự động, xuất `.txt` và in phiếu.
  - Hồ sơ ca và bản nháp lưu trong **IndexedDB** của trình duyệt tại máy trạm, tách khỏi CSDL doanh thu. Không xóa dữ liệu trang hoặc dùng cửa sổ ẩn danh nếu cần giữ ca để xem lại.
  - Chỉ dùng **PhoWhisper local** để nhận dạng. Mã Cloud STT/TTS đã được gỡ; kiểm tra phụ thuộc chặn việc thêm lại API speech của trình duyệt có thể dùng dịch vụ ngoài. Trang `speech.html` cũng cần đăng nhập qua máy chủ nội bộ.
  - Tự động chặn chuyển mục hoặc đăng xuất khi đang bật micro hoặc còn bản nháp chưa lưu xong.

---

## Phần II · Kiến trúc Kỹ thuật, Bảo mật & Kiểm thử

### 1. Kiến trúc nguồn chân lý duy nhất bằng Python

Chi tiết ngôn ngữ miền và quyết định kiến trúc được ghi nhận tại:
- Từ điển miền nghiệp vụ: [GLOSSARY.md](GLOSSARY.md)
- [ADR 0001 — Giữ cổng HTTP Node.js và hội tụ toàn bộ logic nghiệp vụ/xuất file về Python](docs/adr/0001-python-single-source-of-truth-behind-node-gateway.md)
- [ADR 0002 — Hợp nhất Dashboard & Vú Voice trên một trang local với kho ca lưu trình duyệt](docs/adr/0002-monorepo-with-browser-local-vu-voice-storage.md)

```text
Clinic-KhoaVu-Local-v8/
├── backend/
│   ├── server.mjs, auth.mjs, workspace.mjs, python-data.mjs   # Cổng HTTP :4180, Auth scrypt, CSRF, SQLite, hàng đợi Python & proxy /speech-api
│   └── python/                                                # Nghiệp vụ dữ liệu và xuất file
│       ├── data_engine.py, dashboard_view.py                  # Điều phối tác vụ JSON & tổng hợp view cho UI
│       ├── ingestion.py, excel_formula.py, ocr_table.py       # Đọc Excel/CSV, giải công thức RAM, Windows OCR
│       ├── weekly_sheet.py, weekly_sections.py, datakhoa_stream.py, price_memory.py
│       ├── data_rules.py, classification.py, revenue_engine.py, workspace_rules.py
│       └── reporting.py, presentation.py, quality_check.py    # Xuất Excel (.xlsx) & Giao ban PowerPoint (.pptx) bằng openpyxl / python-pptx
├── shared/
│   ├── data/     # baseCatalog.json, fixedSheetServices.json, serviceCalculationMemory.json, pendingRules.json
│   └── domain/   # Hằng số khoa, catalog helper & schema dùng chung một chiều
├── src/
│   ├── main.jsx, components/, styles/
│   └── features/
│       ├── reports/   # Phân 5 tầng: domain/, ingestion/, storage/, export/, components/
│       ├── dataWorkspace/
│       └── speech/    # SpeechApp.jsx, local-dictation.mjs, navigationState.mjs, ResultsPanel.jsx
├── scripts/      # runtime/, eval/, generators/, setup/, agents/
└── tests/        # Unit & integration tests cho cả Node.js (.test.mjs) và Python (test_*.py)
```

- **Đồ thị phụ thuộc một chiều:** `src/` → `shared/` ← `backend/`, kiểm tra tự động bằng `npm run check:dependencies`. Ứng dụng xuất Excel/PowerPoint qua Python; thư viện phục vụ kiểm thử vẫn có thể xuất hiện trong `package.json`.

### 2. Bảo mật & Toàn vẹn số liệu

- **Xác thực & Phiên (`backend/auth.mjs`):** Băm mật khẩu `scrypt` + `timingSafeEqual`, mật khẩu tối thiểu 12 ký tự, tối đa 5 phiên hoạt động/tài khoản, giới hạn tần suất đăng nhập 2 lớp (theo IP và tài khoản).
- **Bảo vệ HTTP & Chống Formula Injection (`backend/server.mjs`, `backend/python/reporting.py`):**
  - Chặn `Sec-Fetch-Site: cross-site` trên `/api/*` và `/speech-api/*`, kiểm tra `Origin`/`Host`, `X-CSRF-Token`, `Content-Security-Policy` và `SQLite secure_delete`.
  - Mọi ô chuỗi bắt đầu bằng `=`, `+`, `-`, `@` khi xuất Excel đều được vô hiệu hóa thực thi công thức (CWE-1236); số tiền VND tính bằng số nguyên chính xác.

- **Ranh giới dữ liệu:** mặc định chỉ nhận Host loopback đúng cổng; origin phải khớp cả giao thức, tên máy và cổng. STT local cần phiên đăng nhập và CSRF. Chỉ phục vụ trang ứng dụng và tài nguyên giao diện cho phép; chặn database, file cấu hình, JSON tùy ý, source map và liên kết vượt khỏi thư mục build. Phản hồi dùng `no-store`, `no-referrer`; lỗi nội bộ không ghi thông điệp ngoại lệ thô vào log.
- Cổng `4173` chỉ xem trước file tĩnh, không proxy speech hoặc phân phối bộ âm thanh kiểm thử. Dùng `4180` để làm việc với dữ liệu. Triển khai HTTPS qua proxy cần cấu hình `CLINIC_ORIGIN` đúng origin và `CLINIC_SECURE_COOKIE=1`; xem [hướng dẫn backend](backend/README.md#cấu-hình-triển-khai-nội-bộ).
- Trước khi đăng nhập, ứng dụng gỡ service worker và cache giao diện speech cũ; giữ nguyên ca/bản nháp trong IndexedDB. Nếu chưa xác nhận gỡ được cache, ứng dụng dừng ở màn hình lỗi. Đóng các tab cũ rồi tải lại dashboard để dùng bản mới.
- Phiên hết hạn xóa danh tính, CSRF và cache dữ liệu trong bộ nhớ. Phản hồi cũ không được nạp lại dữ liệu hoặc gửi chỉnh sửa bằng phiên đăng nhập mới. Đăng nhập chỉ hoàn tất khi tải đủ workspace và nhãn đối soát; hai luồng đăng nhập/khôi phục dùng chung cách khởi tạo phiên.
- Thay đổi trạng thái/vai trò tài khoản, thu hồi phiên và audit được lưu trong cùng giao dịch; dữ liệu không hợp lệ hoặc lỗi giữa chừng không được để lại thay đổi một phần.
- Database, bản sao lưu và IndexedDB vẫn là dữ liệu nhạy cảm trên máy, chưa có mã hóa ở tầng ứng dụng. Cần bảo vệ tài khoản Windows và quyền thư mục, dùng thiết bị/mã hóa ổ đĩa theo chính sách đơn vị. Lịch sử Git và file đã xuất trước đây không tự được thu hồi.

### 3. Lệnh Kiểm thử, Kiểm toán & Đóng gói

```powershell
# Kiểm tra ranh giới kiến trúc một chiều & cấm thư viện xuất file phía client
npm run check:dependencies

# Chạy toàn bộ kiểm thử tự động (Node.js + Python unittest)
npm run test:all

# Kiểm toán đối chiếu độ chính xác doanh thu (sai số 0%)
npm run audit
node scripts/eval/audit-revenue.mjs

# Chế độ phát triển giao diện (Vite) hoặc đóng gói production vào dist/
.\CHAY-CODE.cmd
npm run build

# Kiểm tra lỗi khoảng trắng trong thay đổi
git diff --check
```

CI dùng Node.js `22.14.0` và Python `3.11`. Khi chuẩn bị môi trường kiểm thử riêng, cài dependency bằng `npm ci` và `python -m pip install -r requirements-ci.txt`. Có thể đặt `CLINIC_PYTHON` để chọn Python cho `npm run test:python`.

Kiểm thử audio tự tạo fixture WAV trong thư mục tạm, không cần tải model hoặc bộ âm thanh local. Khi đã có đủ bộ mẫu cục bộ, kiểm tra riêng bằng `python scripts/eval/check-speech-package.py speech-test-data`.

Kiểm tra riêng nhãn hiển thị, biệt danh nhân sự và khả năng đọc dữ liệu cũ:

```powershell
node --test tests/demoPrivacy.test.mjs tests/legacyCompatibility.test.mjs
node --test tests/securityBoundaries.test.mjs tests/speech-local.test.mjs
```

Các ca này kiểm tra tên dashboard, nhãn mẫu, ưu tiên cấu hình mới, tài khoản/phiên SQLite tạm, localStorage, IndexedDB và định dạng sao lưu cũ. Test `backendSession.test.mjs` kiểm tra phiên hết hạn, đổi phiên và phản hồi đến muộn; `dashboardLauncher.test.mjs` chạy launcher với database tạm và cổng tự chọn. Chúng đều nằm trong `npm test` và CI; không dùng database vận hành.

### 4. Quy tắc đóng góp và agent

- Identifier, tên test và log kỹ thuật dùng tiếng Anh. Docs/note dùng tiếng Việt; UI theo ngôn ngữ người dùng.
- Code mới hoặc sửa không thêm comment/docstring giải thích. Agent phải đọc code để hiểu hành vi; ngoại lệ license, shebang và pragma theo [quy trình làm việc](docs/agent-workflow.md).
- Hành vi mới hoặc đổi cần ca test mới. Bug fix cần test hồi quy chứng minh lỗi trước sửa và đạt sau sửa.
- Mọi thay đổi vào `main` đi qua PR, cập nhật với `main` và đạt bốn check trên HEAD mới nhất: `Node tests`, `Python tests`, `Build`, `Dependency boundaries`. Bảo vệ nhánh phía GitHub chưa bật theo yêu cầu người dùng.
- Khi có số đo đáng tin cậy cho thấy context vượt 50%, agent cập nhật bàn giao rồi dừng để người dùng compact hoặc mở phiên mới. Cấu hình Codex xét ngưỡng ở cuối lượt; hook cần được tin cậy riêng trên mỗi máy/clone. Xem [cơ chế và giới hạn](docs/agent-context.md).
- Chỉ dùng lựa chọn miễn phí. Không đưa secret, thông tin bệnh nhân, dữ liệu vận hành hoặc model vào commit; test dùng dữ liệu giả lập.

Quy tắc đầy đủ và cách cập nhật `AI_HANDOFF.md` nằm trong [AGENTS.md](AGENTS.md) và [quy trình làm việc](docs/agent-workflow.md).


### 5. Cập nhật phiên bản và dữ liệu cũ

Cài mới dùng cấu hình `CLINIC_*`, database `backend/data/clinic.sqlite`, cookie `clinic_session` và định dạng sao lưu `clinic-backup-v1`. Cấu hình mới được ưu tiên; adapter vẫn đọc cấu hình và dữ liệu phiên bản cũ. Nếu database mới chưa tồn tại, ứng dụng tiếp tục dùng database cũ ở vị trí mặc định khi có, giữ tài khoản và dữ liệu. Bản cập nhật không tự di chuyển hay xóa database.

Trước khi dùng bản mới, đóng các tab phiên bản cũ để tránh ghi đồng thời bằng hai bộ khóa. Giữ dữ liệu trình duyệt và database hiện có; sao lưu theo [hướng dẫn backend](backend/README.md#sao-lưu-và-khôi-phục). Chi tiết localStorage, IndexedDB và cookie nằm tại [tương thích cấu hình cũ](backend/README.md#tương-thích-cấu-hình-cũ).

Dữ liệu nhập được giữ theo nguồn để đối soát, không tự gộp các bác sĩ có tên khác nhau. Việc đổi nhãn mặc định không ẩn danh dữ liệu đã nhập, bản chốt hoặc lịch sử Git. Ảnh chụp, workbook minh họa cũ và thư mục dữ liệu local không được phân phối trong bản hiện hành; dùng fixture tổng hợp trong `tests/fixtures/` để kiểm thử.
