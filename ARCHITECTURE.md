# Kiến trúc hiện hành

Chủ sở hữu: phụ trách kỹ thuật. Đối chiếu mã ngày 04/12/2026; đọc lại module liên quan trước khi sửa. Tài liệu chỉ đường và ghi ranh giới; code là bằng chứng hành vi thực tế.

```mermaid
flowchart LR
  UI[React / Vite] --> API[Node HTTP gateway]
  API --> DB[(SQLite doanh thu)]
  API --> PY[Python JSON subprocess]
  PY --> EXPORT[Excel / PowerPoint]
  UI --> IDB[(IndexedDB ca speech)]
  API --> LOCAL[PhoWhisper local]
```

| Thành phần | Điểm đọc code | Trách nhiệm |
|---|---|---|
| Dashboard | `src/main.jsx`, `src/features/reports/` | Giao diện, kho/kỳ, xác nhận nhập, xem cách tính |
| Gateway | `backend/server.mjs`, `auth.mjs`, `database.mjs`, `workspace.mjs` | HTTP, phiên, quyền, CSRF, lưu kho và revision |
| Cầu nối Python | `backend/python-data.mjs` | Tác vụ công khai, lọc payload, hàng đợi, timeout subprocess |
| Nghiệp vụ dữ liệu | `backend/python/data_engine.py` và module cùng thư mục | Điều phối JSON, nhập, tính, tổng hợp, xuất file |
| Khái niệm dùng chung | `shared/domain/`, `shared/data/` | Hằng số/schema, dữ liệu quy tắc; không phụ thuộc ngược UI/backend |
| Vú Voice | `src/features/speech/SpeechApp.jsx`, `results.mjs` | Mount trực tiếp trong dashboard và trang speech, thu/soát, bản nháp và kết quả |
| Nhận dạng local | `scripts/runtime/speech-server.py`, `speech_config.py` | PhoWhisper local qua proxy `/speech-api/` |
| Thông báo | `backend/notifications.mjs`, `src/components/NotificationBell.jsx` | Danh sách từ audit, lọc theo quyền và trạng thái đọc riêng tài khoản |

Gateway gọi Python bằng JSON qua stdin/stdout. Frontend không import bridge backend. Xuất Excel/PowerPoint của ứng dụng qua Python; dependency phục vụ test có thể vẫn có trong `package.json`.

`briefing_inputs.py` trích chỉ số/bảng bác sĩ có căn cứ nguồn và trả tại `overview_bundle.briefingInputs`. `SupplementalInput.jsx` ưu tiên nguồn trước giá trị cục bộ; chỉ phần thiếu mới cho bổ sung. `weeklyActivity.mjs` gom sản lượng từng tuần và từng dịch vụ; `weeklyComparison` kiểm tra bản tổng hợp trùng tuần và tạo chuỗi so sánh. `main.jsx` truyền riêng các dòng file đang chọn đã bỏ dòng bị loại; `DataWorkspace.jsx` gọi validation Python cho toàn file, tách khỏi kỳ đang xem, hiển thị cột tổng tuần và bảng tổng dịch vụ. Đã bỏ biểu đồ so sánh riêng từng dịch vụ. Chọn cột mở các dòng hợp lệ đóng góp của đúng tuần. Dòng SUMMARY-/WK- dùng tuần nguồn thay vì suy thành sản lượng ngày cuối tuần. Bảy bảng giao ban hiển thị liên tiếp sẵn, vẫn theo kỳ đang xem. Bảng khám chỉ có bác sĩ/lượt khám/tái khám; bảng dịch vụ CĐHA lấy số lượng/tiền nguồn qua `standardGiaoBanModel.mjs`, không chia theo bác sĩ; bộ xuất slide hiện có giữ nguyên.

Khối bảy bảng tại Tổng quan/Chi tiết dùng `src/features/reports/domain/briefingTables.mjs` để tạo biểu đồ/bảng từ `standardGiaoBanModel.mjs`. `BriefingTablesDashboard.jsx` áp phạm vi nguồn/kỳ; `BriefingTables.jsx` hiển thị; cấu hình tổng hợp dùng `useGiaoBanOps.mjs`. Bộ slide giao ban và các bộ xuất Python được giữ nguyên. Xem [phạm vi và đơn vị đếm](docs/36-BANG-GIAO-BAN.md).

Thao tác `resume-editing` qua workspace transition lưu nguyên snapshot hiện tại vào `archivedReports` rồi bỏ khóa vùng nguồn. Chỉ admin/editor được thực hiện; bản cũ và nguồn phải giữ nguyên trong thao tác này. Node lưu snapshot và audit trong giao dịch có kiểm tra revision. Bảng nhập bổ sung giao ban dùng cấu hình hiển thị cục bộ riêng, không sửa snapshot.

## Ranh giới cần bảo vệ

`SupplementalServiceModal.jsx` nhận tên/mã/đơn giá/số lượng và hai khoa, xem trước bằng phép tính VND dùng chung. `main.jsx` gửi đề nghị bổ sung qua workspace transition `append-supplemental-service`. `supplemental_service.py` tạo dòng tổng hợp tuần có `source_kind=SUPPLEMENTAL`, cập nhật danh mục khi mã mới và kiểm tra nguồn/kỳ/trùng; `workspace_rules.py` tính lại từ trạng thái hiện tại, kiểm tra quyền/khóa/revision và lưu cùng audit qua SQLite hiện có. Không mở thêm endpoint công khai. Hai engine doanh thu dùng đơn giá xác nhận trên dòng bổ sung; giá và dòng cũ không đổi. Bộ chọn bổ sung của ô thiếu và nút đầu khối bảy bảng dùng chung form.

`overviewState.mjs` chỉ nhận kết quả tổng quan khớp khóa yêu cầu hiện tại. Khi đổi kỳ, file hoặc cấu hình giá, các bảng dịch vụ chờ kết quả mới; lỗi tính có nút thử lại và không dùng số liệu kỳ cũ. Thao tác chốt cũng kiểm tra trạng thái này. `weeklyActivity.mjs` chỉ tạo tổng tuần, bảng dịch vụ và dòng truy nguồn; không còn tạo chuỗi biểu đồ từng dịch vụ đã bỏ. Bộ chọn nguồn trong `DataWorkspace.jsx` có một lựa chọn khi chỉ có một sheet; nhiều sheet vẫn có lựa chọn toàn nguồn.

- Hướng import: `src/ → shared/ ← backend/`; `shared/` không import ngược. Kiểm chứng bằng `scripts/eval/check-dependencies.mjs` và test tương ứng.
- Kho dịch vụ và tổng hợp của khoa tách logic; định tuyến đọc `src/features/reports/domain/dualStream.mjs`, `ingestion/prepareImport.mjs`.
- Kho doanh thu dùng SQLite qua gateway, kiểm tra revision/quyền khi ghi. Test dùng database tạm; không lấy kho đang vận hành làm fixture CI.
- Ca/bản nháp speech lưu IndexedDB của origin đang chạy. Dashboard hợp nhất dùng `http://127.0.0.1:4180`; standalone có thể có kho origin khác. Không tự chuyển dữ liệu `4173` sang `4180`.
- Speech chỉ dùng `local-dictation.mjs` → proxy cùng origin → PhoWhisper loopback. Đã gỡ provider cloud, nhánh cache offline và cầu nối iframe cũ; `navigationState.mjs` giữ kiểm tra công việc chưa lưu khi chuyển mục qua ref React. `csrfHeaders` lấy token phiên hiện tại cho mỗi đoạn WAV. Trang speech mở trực tiếp đi qua `BackendGate`; kiểm tra phụ thuộc chặn API speech trình duyệt có thể gửi dữ liệu ra ngoài.
- `backend/http-security.mjs` kiểm tra Host/origin trước định tuyến và giới hạn file tĩnh bằng danh sách loại tài nguyên cùng đường dẫn thực. Mặc định chỉ nhận Host loopback đúng cổng; triển khai qua HTTPS cần origin khai báo tường minh, không tin `X-Forwarded-Host` để cấp quyền. SQLite/IndexedDB và bản xuất chưa có mã hóa tầng ứng dụng; không suy ra dữ liệu cũ hoặc lịch sử Git đã được ẩn danh.
- `BackendGate` chờ `retireSpeechShell.mjs` gỡ worker `/speech-sw.js` và cache có tiền tố `vu-voice-shell-` trước khi kiểm tra phiên; lỗi dọn cache chặn khởi tạo. Không xóa IndexedDB hoặc dữ liệu ca. Cổng preview chỉ xem file tĩnh; các tab bản cũ cần đóng và tải lại.
- `public/speech-sw.js` chỉ phục vụ nâng cấp worker đã cài: xóa cache shell cũ rồi tự hủy đăng ký, không giữ bản ứng dụng offline mới. `client.mjs` dùng một quy trình khởi tạo phiên và số thế hệ phiên để chặn phản hồi/chỉnh sửa đi qua ranh giới đăng nhập. Nhận 401 xóa toàn bộ cache trong bộ nhớ; lỗi từ phiên cũ không được hủy phiên mới.
- `start-dashboard-speech.mjs` là launcher duy nhất cho dashboard và model local, dùng `CLINIC_PORT/HOST/SECURE_COOKIE`, xử lý dừng máy chủ và ngắt model. Chế độ nhập tay bỏ khóa speech còn sót. `shared/config/pythonEnvironment.mjs` dùng chung cho subprocess dữ liệu và speech, chỉ truyền biến hệ thống cùng giá trị runtime được cấp tường minh.
- `auth.mjs/updateUserAccess` kiểm tra kiểu trạng thái và vai trò trước khi ghi; cập nhật quyền, thu hồi phiên và audit trong cùng giao dịch. Lỗi ở bước nào cũng hoàn tác toàn bộ thay đổi quyền.
- Chuông dùng `audit.notification_type` với registry tiêu đề cố định, không trả detail/username/IP hoặc nội dung nguồn. Thay đổi báo cáo được phân loại từ trạng thái trước/sau đã kiểm tra và lưu cùng giao dịch; rollback không tạo thông báo. `notification_reads` lưu dấu đọc theo tài khoản và ID audit. Mốc đọc chụp khi mở chuông giữ thông báo mới ở trạng thái chưa đọc. `notificationNavigation.mjs` ánh xạ loại sự kiện tới trang sẵn có bằng danh sách cố định, không nhận URL hoặc định danh ca từ feed. Bấm một mục tải trạng thái hiện tại, giữ guard rời ca chưa lưu rồi mới ghi receipt cho đúng ID. Mở thành công nhưng ghi receipt lỗi vẫn giữ nội dung đã mở và cho thử lại. Thông báo siêu âm mở mục Kết quả; không đồng bộ dữ liệu ca giữa thiết bị. Thông báo tài khoản chỉ mở nội dung chung.
- `deviceNotifications.mjs` báo sau khi lưu kết quả/soát ca hoặc cấu hình giao ban thành công. Backend chỉ nhận loại sự kiện cho phép và UUID ngẫu nhiên, không nhận ID ca hoặc dữ liệu bệnh nhân. Outbox riêng tài khoản giữ nguyên UUID khi thử lại; `notification_device_events` chống trùng trong cùng giao dịch audit. Sự kiện từ thiết bị được ghi rõ là thiết bị báo, không coi là chứng nhận hồ sơ lâm sàng từ server. Lỗi gửi không biến thao tác lưu ca đã thành công thành thất bại.
- Bảo toàn dữ liệu, tài khoản và trọng số model ngoài phạm vi tác vụ.

## Tìm lý do và kiểm chứng

- [ADR 0001](docs/adr/0001-python-single-source-of-truth-behind-node-gateway.md): gateway Node, nghiệp vụ Python.
- [ADR 0002](docs/adr/0002-monorepo-with-browser-local-vu-voice-storage.md): dashboard/speech cùng repo, kho ca trình duyệt.
- Runtime ở `scripts/runtime/`, kiểm chứng ở `scripts/eval/`; dependency ở `package.json`, `backend/python/requirements.txt`, `scripts/setup/`.
- Lệnh kiểm chứng và CI: [docs/agent-workflow.md](docs/agent-workflow.md). Số test/trạng thái runtime trong tài liệu cũ không phải bằng chứng hiện tại.

Khi sửa ranh giới, giao thức hoặc nơi lưu, cập nhật bản đồ cùng thay đổi. Tạo ADR khi quyết định khó đảo ngược, dễ gây ngạc nhiên nếu thiếu lý do và có đánh đổi thực sự.

`DeptGrowthDashboard.jsx` luôn hiển thị khối so sánh kỳ, thẻ tổng hợp và bảng tổng hợp khi có dữ liệu; không có trạng thái ẩn/mở so sánh. `DeptCurrentOverview.jsx` tự đọc dịch vụ/nguồn thu của kỳ đang xem khi mount và khi đổi kỳ, không phụ thuộc thao tác chọn cột hoặc dòng.

`PaperBriefingSupplement.jsx` được nối sau bảng cũ, dùng `paperBriefingSupplement.mjs` để thêm biểu đồ, ngày làm việc, chi tiết can thiệp và bác sĩ CĐHA. Khối mới dùng cùng dòng hợp lệ/file/sheet/kỳ, giữ cấu hình bổ sung riêng khóa nguồn/kỳ và không đổi bộ xuất. Dịch vụ can thiệp tách mô bệnh học/PHCN; phân bổ dùng chung `parseDoctorCounts`. Xem [nguồn và đơn vị của khối bổ sung](docs/37-BO-SUNG-GIAO-BAN-THEO-GHI-CHU.md).

Theo làm rõ ngày 09/12/2026, `sourceServiceTables.mjs` tạo danh sách bác sĩ và các cột mã/tên dịch vụ từ đúng dòng của file/sheet/kỳ. `BriefingTablesDashboard.jsx` dùng cùng nguồn cho bảng chuyên môn hiện có và phần bổ sung; `withSourceServiceTables` chỉ điều chỉnh model hiển thị, không đổi model xuất cũ hoặc dữ liệu lưu. Khóa ngày làm việc lưu cục bộ chỉ bổ sung giá trị cho người có trong nguồn hiện tại, không thêm tên vào danh sách.
