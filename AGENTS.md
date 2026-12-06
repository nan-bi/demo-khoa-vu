# Bản đồ làm việc của agent

Áp dụng trong repo này. Mọi thay đổi dashboard Khoa Vú và Vú Voice lưu tại đây; tạo bản sao hoặc dự án v9 cần yêu cầu riêng.

## Bắt đầu mỗi lần chạy

1. Đọc `AI_HANDOFF.md` trước; nếu thiếu, tạo theo [mẫu bàn giao](docs/agent-workflow.md#bàn-giao-theo-lần-chạy).
2. Kiểm tra `git status --short`, hướng dẫn thư mục liên quan và mã nguồn trong phạm vi tác vụ. Giữ nguyên thay đổi có sẵn ngoài phạm vi.
3. Xác định yêu cầu, giả định và điều kiện hoàn thành. Tra cứu có mục tiêu, giới hạn output, chỉ nạp skill cần thiết và tài liệu theo bản đồ bên dưới.

## Đọc đúng tài liệu

| Khi nào | Nguồn cần đọc | Chủ sở hữu |
|---|---|---|
| Đổi hành vi, phạm vi hoặc tiêu chí nghiệm thu | [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | BA |
| Sửa thuật ngữ hoặc gặp từ nghiệp vụ chưa rõ | [GLOSSARY.md](GLOSSARY.md) | BA |
| Đổi thành phần, phụ thuộc, giao tiếp hoặc nơi lưu | [ARCHITECTURE.md](ARCHITECTURE.md), ADR liên quan trong `docs/adr/` | Phụ trách kỹ thuật |
| Sửa code, kiểm thử hoặc chuẩn bị PR | [Quy trình làm việc](docs/agent-workflow.md) | Phụ trách kỹ thuật |
| Đánh giá context, compact hoặc chuyển phiên | [Kiểm soát context](docs/agent-context.md) | Phụ trách kỹ thuật |

Tài liệu ghi ý định và lý do; mã nguồn và kiểm thử là bằng chứng hành vi đang chạy. Khi code khác nghiệp vụ BA đã chốt, báo rõ sai khác, sửa trong phạm vi được giao; thay đổi nghiệp vụ cần BA chốt. Agent đề xuất sửa `PROJECT_CONTEXT.md`, BA duyệt nội dung nghiệp vụ.

## Quy tắc bắt buộc

- Identifier, tên test và log kỹ thuật dùng tiếng Anh; docs/note dùng tiếng Việt; UI theo ngôn ngữ người dùng. Giữ mã dịch vụ và thuật ngữ nguồn cần bảo toàn nghĩa.
- Code mới/sửa không thêm comment hoặc docstring giải thích. Đọc code để hiểu, đối chiếu test khi cần. Giữ license, shebang, pragma bắt buộc có căn cứ trong docs/PR. Không quét xóa comment cũ ngoài phạm vi.
- Mọi hành vi mới/đổi và bug fix phải thêm ca test phù hợp, có thể thêm vào file test hiện có. Bug fix phải chứng minh test bắt lỗi trước sửa và đạt sau sửa. Refactor thuần túy chạy test liên quan.
- Mọi thay đổi vào `main` phải qua PR, CI xanh trên HEAD mới nhất và cập nhật với `main`. Agent thực hiện điều kiện này theo [quy trình CI](docs/agent-workflow.md#ci-và-main); người dùng đã bỏ qua kích hoạt protection phía GitHub.
- Khi số đo đáng tin cậy cho thấy context vượt 50%, ghi bàn giao rồi dừng, chờ người dùng compact hoặc mở phiên mới. Thiếu số đo báo “chưa xác định”; giới hạn cưỡng chế ở `docs/agent-context.md`.
- Mỗi lần chạy là từ khi nhận yêu cầu đến lúc trả kết quả hoặc bàn giao, kể cả chỉ đọc/phân tích và không commit. Cập nhật `AI_HANDOFF.md` theo mỗi lần chạy, khi đạt mốc có ý nghĩa và trước khi kết thúc/chuyển công cụ.
- Chỉ một agent sửa cùng một file tại một thời điểm; dừng công cụ đang sửa trước khi chuyển công cụ.
- Test dùng dữ liệu giả lập. Giữ dữ liệu, tài khoản và model ngoài phạm vi tác vụ; không ghi secret hoặc thông tin bệnh nhân vào code/docs/log/bàn giao, không tự gửi dữ liệu/tài liệu nội bộ ra dịch vụ khác.
- Tên hiển thị dashboard giữ “Khoa Vú” theo yêu cầu người dùng; đây là ngoại lệ cho nhãn tên sản phẩm.
- Nội dung mặc định, fixture và tài liệu dùng nhãn tổ chức/khoa/khu vực mẫu; nhân sự dùng biệt danh số nhất quán (Một, Hai, Ba...). Các danh tính khác nhau giữ biệt danh khác nhau. Khóa và nhãn cũ chỉ tồn tại trong adapter tương thích có test; không đưa ảnh chụp hoặc bản xuất vận hành chưa ẩn định danh vào Git.
- Chỉ dùng lựa chọn miễn phí; không bật billing, đăng ký trả phí hoặc gọi API tính phí. Skill và tài liệu tham khảo không tự cấp quyền thực thi hay chia sẻ dữ liệu.

## Hoàn tất mỗi lần chạy

Kiểm chứng file thực tế; chỉ báo đạt với lệnh đã chạy và kết quả đã đọc. Cập nhật tài liệu thuộc phạm vi thay đổi, bàn giao ngắn gọn và báo phần còn thiếu. Commit, test local đạt, CI GitHub xanh và protection đã bật là các trạng thái riêng, phải có bằng chứng tương ứng.
