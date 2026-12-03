# Thiết kế bộ tài liệu điều phối agent

Trạng thái: người dùng đã chốt cả hai vòng phỏng vấn; triển khai theo các quyết định dưới đây. Cập nhật: 04/12/2026 (Asia/Saigon). Hướng dẫn hiện hành nằm ở `AGENTS.md`; bản này giữ dấu vết quyết định.

## Các quyết định người dùng đã chốt ở vòng 1

- Áp dụng cho repo `VinMec-KhoaVu-Local-v8`. Đưa `AGENTS.md` vào Git để dùng chung. Hướng dẫn workspace cha trỏ vào repo; bàn giao phiên giữ cục bộ.
- `AGENTS.md` là bản đồ: quy tắc bắt buộc, trình tự làm việc và điều kiện đọc từng tài liệu.
- `PROJECT_CONTEXT.md` do BA sở hữu: mục tiêu, phạm vi, người dùng, quy tắc nghiệp vụ và tiêu chí nghiệm thu. Agent đề xuất thay đổi; BA quyết định nội dung nghiệp vụ.
- `ARCHITECTURE.md` do người phụ trách kỹ thuật sở hữu: hiện trạng thành phần, ranh giới, luồng dữ liệu và ràng buộc kỹ thuật. Quyết định có đánh đổi đáng kể được xét theo tiêu chí ADR.
- `GLOSSARY.md` giữ thuật ngữ nghiệp vụ thống nhất. Chưa có thuật ngữ nghiệp vụ mới cần thêm trong buổi phỏng vấn này.
- `AI_HANDOFF.md` ghi công việc đang dở, bằng chứng kiểm chứng và bước tiếp theo; cập nhật theo mỗi lần agent chạy, không phụ thuộc commit. Chi tiết đã chốt ở vòng 2 bên dưới.
- Identifier, tên test và log kỹ thuật dùng tiếng Anh. Docs/note dùng tiếng Việt; UI theo ngôn ngữ người dùng; giữ nguyên mã dịch vụ và thuật ngữ nguồn khi cần bảo toàn nghĩa.
- Người dùng bổ sung: không comment trong file code; agent muốn hiểu hành vi phải đọc mã nguồn, không suy đoán từ comment. Phạm vi đã chốt ở vòng 2 bên dưới.
- Thêm hoặc thay đổi hành vi phải thêm ca kiểm thử phù hợp; có thể thêm ca vào file test hiện có. Bug fix cần test hồi quy chứng minh bắt được lỗi trước sửa. Refactor thuần túy chạy bộ test liên quan.
- CI xanh là điều kiện bắt buộc được cấu hình chặn merge vào `main`. Required checks và chính sách bypass đã chốt ở vòng 2 bên dưới.
- Ưu tiên kiểm chứng cưỡng chế ngưỡng context trên Codex app, sau đó mới mở rộng sang CLI/Claude Code/Antigravity. Không dùng kích thước transcript hoặc tổng token tích lũy thay cho số đo context hiện tại.

## Khảo sát ban đầu trước triển khai · 03/12/2026

- Repo Git nằm trong `D:\AI VIN\VinMec\VinMec-KhoaVu-Local-v8`; thư mục cha là workspace.
- `git check-ignore -v AGENTS.md AI_HANDOFF.md` xác nhận cả hai đang bị ignore bởi `.gitignore`. Chưa sửa ignore.
- Có `GLOSSARY.md`, `docs/adr/0001-python-single-source-of-truth-behind-node-gateway.md` và `docs/adr/0002-monorepo-with-browser-local-vu-voice-storage.md`. Chưa thấy `PROJECT_CONTEXT.md` hoặc `ARCHITECTURE.md` được Git theo dõi.
- `package.json` có `test`, `test:python`, `test:all`, `build`; có `scripts/eval/check-dependencies.mjs`. Chưa thấy workflow CI được Git theo dõi. Chưa kiểm tra branch protection trên GitHub.
- Có 15 file dữ liệu bị xóa local từ trước; không xử lý các thay đổi này trong tác vụ tài liệu.

## Khảo sát khả năng quản lý context ban đầu

- Công cụ của phiên này chưa cung cấp API trực tiếp để đọc tỷ lệ context hoặc buộc compact. Đây là giới hạn của bộ công cụ đang thấy, không phải kết luận Codex app không hỗ trợ.
- [Configuration Reference](https://learn.chatgpt.com/docs/config-file/config-reference) mô tả `model_auto_compact_token_limit`, `model_context_window`, `model_auto_compact_token_limit_scope` và `model_post_turn_compact_threshold_percent`. Các ngưỡng này có thời điểm và phạm vi tính khác nhau; chưa chọn cơ chế áp dụng.
- [Hooks](https://learn.chatgpt.com/docs/hooks) mô tả `PreCompact` và `PostCompact`; hook trước compact có thể dừng trước thao tác compact. Hook `PreModelRequest`/`PostModelRequest` chỉ phục vụ chẩn đoán, không chặn yêu cầu model. Token usage theo request chưa tự chứng minh tỷ lệ context đang chiếm.
- Tài liệu được đối chiếu ngày 03/12/2026. Chưa xác minh bản app đang chạy nạp được cấu hình/hook nói trên; chưa cài hoặc kích hoạt hook.
- Thử `codex --help` trong sandbox gặp `EPERM` tại bước Node truy cập đường dẫn người dùng; chưa thu được thông tin khả năng CLI từ lệnh này. Không thay cấu hình toàn máy hoặc gọi dịch vụ suy luận.

## Vòng 2 đã được người dùng chốt

- Một run là từ lúc nhận yêu cầu đến khi trả kết quả hoặc bàn giao, kể cả chỉ đọc/phân tích, không phụ thuộc commit. Bàn giao giữ trạng thái mới nhất; lịch sử dài lưu cục bộ ngoài context mặc định.
- Cấm comment/docstring giải thích trong code mới/sửa; không quét xóa comment cũ ngoài phạm vi. Giữ license, shebang, pragma bắt buộc có căn cứ trong docs/PR.
- Khi nghiệp vụ và code khác nhau, nêu sai khác; sửa theo phạm vi được giao. BA chốt thay đổi nghiệp vụ; agent không tự sửa context để hợp thức hóa code.
- `main` bắt buộc PR, Node tests/Python tests/Build/Dependency boundaries xanh trên HEAD mới nhất, cập nhật với `main`, áp dụng cả admin và không bypass thường trực.
- Số đo context đáng tin cậy vượt 50%: ghi bàn giao rồi dừng để người dùng chọn compact hoặc phiên mới. Thiếu số đo thì báo chưa xác định, không suy đoán hoặc chặn mù.

## Triển khai và bằng chứng

Bộ tài liệu gồm `AGENTS.md`, `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, quy trình agent, hướng dẫn context và workflow CI. Hook native dừng trước tự compact; phần trăm native xét ở cuối lượt, chưa phải chặn tuyệt đối giữa lượt. Tình trạng kích hoạt và kiểm chứng ở `docs/agent-context.md`; kết quả chạy thực tế ở bàn giao cục bộ.

Ngày 04/12/2026, người dùng yêu cầu kích hoạt, chọn chỉ `origin` (`nan-bi/VMTC-KHOA-VU`), sau đó bỏ qua bảo vệ nhánh và yêu cầu commit/push bộ quy tắc. Payload protection được bỏ; giữ điều kiện CI xanh/PR như quy tắc làm việc. Không nâng gói hoặc đổi kho public.

Sau khi PR của `origin` được merge theo yêu cầu, người dùng chỉ định thêm `prototype-workspace-2026/TC-14` làm nơi nhận bộ quy tắc. Phạm vi mới gồm đúng các file hướng dẫn/CI/hook và kiểm thử liên quan, giữ nguyên tài liệu BA và dữ liệu riêng của TC-14; không tự mở rộng sang `demo`.
