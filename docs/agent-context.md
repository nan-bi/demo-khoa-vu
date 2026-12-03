# Kiểm soát context của agent

Quy tắc đã chốt: có số đo đáng tin cậy vượt 50% thì cập nhật bàn giao và dừng để người dùng compact hoặc mở phiên mới. Thiếu số đo báo “chưa xác định”. Token tích lũy, kích thước transcript và số dòng file không phải tỷ lệ context hiện tại.

## Cơ chế đã chuẩn bị cho Codex local

- `.codex/config.toml`: `model_post_turn_compact_threshold_percent = 50`, yêu cầu Codex xét tự compact khi context đạt 50% cửa sổ khả dụng **ở cuối lượt**. Ngưỡng native có thể kích hoạt tại 50%, sớm hơn quy tắc vượt 50%.
- `.codex/hooks.json`: hook `PreCompact` đồng bộ gọi `scripts/agents/context-guard.mjs`.
- Với `trigger=auto`, script ghi điểm dừng không chứa nội dung chat vào `AI_HANDOFF.md`, giữ nguyên tổng kết công việc, trả `continue: false` để dừng trước compact. Lặp cùng session/turn không ghi trùng.
- Với `trigger=manual`, cho phép compact người dùng chủ động yêu cầu. Payload thiếu nguồn compact không bị diễn giải thành tỷ lệ sử dụng.
- Hook không đọc transcript, không đoán phần trăm, không gọi mạng hoặc dịch vụ suy luận. Điểm dừng tự động không thay trách nhiệm agent cập nhật bàn giao trong mỗi run.

## Kích hoạt và kiểm chứng trên app

1. Mở repo đúng thư mục trong Codex local; dự án phải được tin cậy để nạp cấu hình dự án.
2. Xem và duyệt hook bằng **Review hooks** hoặc **Settings > Hooks**; CLI dùng `/hooks`. Codex yêu cầu tin cậy định nghĩa hook hiện tại; thay đổi hook có thể cần duyệt lại. Không tự sửa kho trust hoặc dùng cờ bỏ qua bước duyệt.
3. Xác minh app nạp `model_post_turn_compact_threshold_percent=50` và hiển thị hook từ `.codex/hooks.json`.
4. Khi có lần tự compact thật trong công việc được phép, kiểm tra app dừng, bàn giao có điểm dừng và chưa compact; sau khi người dùng chọn compact thủ công, xác minh app tiếp tục từ bản đã compact. Không phát sinh lời gọi suy luận chỉ để làm đầy context.

## Giới hạn thực tế

- Bản binary đi kèm app được kiểm tra: `0.173.0-alpha.4.1`. Chạy kiểm tra startup với `--strict-config` và override ngưỡng 50% được chấp nhận, không gửi yêu cầu model.
- Ngày 04/12/2026, theo yêu cầu kích hoạt của người dùng: đã đặt riêng repo thành trusted qua API cấu hình Codex và duyệt đúng hook bằng trình quản lý `/hooks`. Kiểm tra lại `config/read` thấy layer ngưỡng 50% được nạp, không bị vô hiệu hóa; `hooks/list` báo `preCompact`, `enabled=true`, `trustStatus=trusted`, không có lỗi/cảnh báo. Đây là trạng thái trên máy hiện tại; bản clone/máy khác cần tin cậy và duyệt riêng.
- Cấu hình phần trăm xét ở cuối lượt; **chưa có chặn tuyệt đối ngay khi vượt 50% giữa lượt**. Ngưỡng tự compact native khác vẫn có thể kích hoạt trước đó. Hook local cũng không bảo vệ mọi đường thực thi chuyên biệt.
- Hook nhận nguồn compact nhưng không nhận tỷ lệ context. Thông báo dừng không được khẳng định “đã đo >50%”. Nếu native setting bị bỏ qua, dừng ở tự compact mặc định không chứng minh ngưỡng 50% đang hoạt động.
- Hook command local không áp dụng cho điều phối cloud chỉ vì công cụ chạy trên máy. App/local, CLI và phiên điều phối cloud phải xác minh riêng; hiện chưa có adapter cho Claude Code/Antigravity.
- Test fixture chứng minh script và giao thức output; trạng thái trusted/enabled đã xác minh trên tiến trình local mới. Chưa phát sinh sự kiện tự compact thật từ app hiện tại và không tạo yêu cầu model chỉ để làm đầy context.

Nguồn chính thức đối chiếu 03–04/12/2026: [Configuration Reference](https://learn.chatgpt.com/docs/config-file/config-reference), [Hooks](https://learn.chatgpt.com/docs/hooks). Ranh giới dữ liệu và lệnh kiểm chứng ở [agent-workflow.md](agent-workflow.md).
