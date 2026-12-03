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

## Ranh giới cần bảo vệ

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
