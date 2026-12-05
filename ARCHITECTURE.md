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
| Vú Voice | `src/features/speech/SpeechDashboard.jsx`, `SpeechApp.jsx`, `results.mjs` | Mount trong dashboard, thu/soát, bản nháp và kết quả |
| Nhận dạng local | `scripts/runtime/speech-server.py`, `speech_config.py` | PhoWhisper local qua proxy `/speech-api/` |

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
- Có Cloud Voice trong `cloudVoice.mjs` và lựa chọn mode trong `SpeechApp.jsx`; sơ đồ chỉ thể hiện đường local. Chưa được suy ra hệ thống hoàn toàn offline hoặc bộ lọc payload loại được định danh trong âm thanh. Chính sách sử dụng cần BA/bảo mật xác nhận.
- Bảo toàn dữ liệu, tài khoản và trọng số model ngoài phạm vi tác vụ.

## Tìm lý do và kiểm chứng

- [ADR 0001](docs/adr/0001-python-single-source-of-truth-behind-node-gateway.md): gateway Node, nghiệp vụ Python.
- [ADR 0002](docs/adr/0002-monorepo-with-browser-local-vu-voice-storage.md): dashboard/speech cùng repo, kho ca trình duyệt.
- Runtime ở `scripts/runtime/`, kiểm chứng ở `scripts/eval/`; dependency ở `package.json`, `backend/python/requirements.txt`, `scripts/setup/`.
- Lệnh kiểm chứng và CI: [docs/agent-workflow.md](docs/agent-workflow.md). Số test/trạng thái runtime trong tài liệu cũ không phải bằng chứng hiện tại.

Khi sửa ranh giới, giao thức hoặc nơi lưu, cập nhật bản đồ cùng thay đổi. Tạo ADR khi quyết định khó đảo ngược, dễ gây ngạc nhiên nếu thiếu lý do và có đánh đổi thực sự.

`DeptGrowthDashboard.jsx` luôn hiển thị khối so sánh kỳ, thẻ tổng hợp và bảng tổng hợp khi có dữ liệu; không có trạng thái ẩn/mở so sánh. `DeptCurrentOverview.jsx` tự đọc dịch vụ/nguồn thu của kỳ đang xem khi mount và khi đổi kỳ, không phụ thuộc thao tác chọn cột hoặc dòng.
