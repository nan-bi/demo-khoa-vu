# Quy trình làm việc trong repo

## Sửa code và kiểm chứng

Đọc code liên quan, xác định hành vi quan sát được, sửa nhỏ nhất đáp ứng yêu cầu. Code mới/sửa không thêm comment/docstring giải thích; license, shebang và pragma bắt buộc cần căn cứ trong docs/PR. Không quét dọn comment cũ ngoài phạm vi.

Hành vi mới/đổi cần ca test mới. Bug fix chạy test hồi quy trên trạng thái chưa sửa để thấy lỗi đúng nguyên nhân rồi chạy lại sau sửa; lỗi thiếu dependency không phải tái hiện bug. Có thể thêm ca vào file test hiện có. Refactor thuần túy chạy test liên quan; docs thuần túy kiểm tra nội dung/liên kết, không viết test giả tăng số lượng.

Lệnh chuẩn tại repo root:

```powershell
npm run test:all
npm run check:dependencies
npm run build
git diff --check
```

Chạy test hẹp khi đang sửa, hoàn tất required checks trước khi đề nghị merge. Dùng dữ liệu giả lập/database tạm. Lỗi có từ trước vẫn chặn merge; ghi bằng chứng, không tắt/skip check để tạo CI xanh.

Test tính toàn vẹn audio tự tạo fixture WAV nhỏ trong thư mục tạm, không cần bộ TTS/model trên máy. Metadata manifest 486 mẫu vẫn được kiểm tra trong CI; khi có bộ audio cục bộ đầy đủ, chạy `python scripts/eval/check-speech-package.py speech-test-data` để đối chiếu hash, định dạng và thời lượng toàn bộ bộ mẫu.

## CI và main

Workflow `.github/workflows/ci.yml` chạy cho PR vào `main`, push `main` và chạy thủ công. Required checks:

| Check | Thực thi |
|---|---|
| `Node tests` | `npm test` |
| `Python tests` | `npm run test:python` |
| `Build` | `npm run build` |
| `Dependency boundaries` | `npm run check:dependencies` |

Mọi thay đổi vào `main` qua PR, bốn check đạt trên HEAD mới nhất và nhánh cập nhật với `main`. Agent tuân thủ điều kiện này trước khi merge.

Ngày 04/12/2026, người dùng chọn phát hành bộ quy tắc/CI chỉ lên `origin` (`nan-bi/VMTC-KHOA-VU`) và yêu cầu bỏ qua bảo vệ nhánh. Kho private hiện trả `403` cho tính năng protection ở gói đang dùng; không nâng gói hoặc đổi public. Điều kiện CI/PR trên đây là quy tắc làm việc, chưa có chặn merge bằng protection phía GitHub.

Sau khi merge bộ quy tắc vào `origin/main`, người dùng yêu cầu đẩy cùng thay đổi sang `tc14` (`prototype-workspace-2026/TC-14`). Tạo nhánh từ `tc14/main`, giữ tài liệu BA hiện có và đưa đúng các file quy tắc/CI sang bằng PR. Yêu cầu này không mở rộng sang remote `demo`.

Không tự đồng bộ sang remote khác. Chỉ ghi “CI GitHub xanh” sau khi đọc run cho đúng SHA. Test local đạt là bằng chứng riêng; không tuyên bố có protection khi chưa kích hoạt.

Ngày 05/12/2026, người dùng yêu cầu push code và cập nhật README lên cả ba remote `origin`, `tc14`, `demo`. Yêu cầu này cho phép đồng bộ bản cập nhật hiện tại trên nhánh làm việc ở ba kho. Giữ lịch sử và tài liệu riêng của từng kho; không tự merge vào `main`.

## Bàn giao theo lần chạy

Một lần chạy bắt đầu khi nhận yêu cầu, kết thúc khi trả kết quả hoặc bàn giao; kể cả chỉ đọc/phân tích, không phụ thuộc commit. Agent chính tổng hợp tác vụ phụ; mỗi file chỉ có một agent ghi tại một thời điểm.

Đọc `AI_HANDOFF.md` đầu tiên. Mỗi run cập nhật khi đạt mốc có ý nghĩa và trước khi kết thúc, ngắt có kiểm soát hoặc đổi công cụ. Khi trở lại sau ngắt cứng, ghi phần chưa xác minh.

```markdown
# Bàn giao hiện hành

- Cập nhật: ngày/giờ Asia/Saigon; run/yêu cầu đang xử lý.
- Mục tiêu và trạng thái:
- Thư mục, nhánh, commit nền nếu liên quan:
- Thay đổi có sẵn cần giữ:
- File đã đổi và lý do:
- Kiểm chứng đã thực chạy: lệnh, kết quả, log cục bộ.
- Chưa kiểm chứng / lỗi / ràng buộc:
- Quyết định mới của người dùng:
- Bước tiếp theo cụ thể:
```

Giữ trạng thái mới nhất ngắn gọn, không sao chép kiến trúc/lịch sử chat. Trước khi rút gọn file dài, lưu nguyên bản tại `.speech-cache/handoff-archive/`; chỉ đọc archive khi cần chi tiết lịch sử. Bàn giao/archive giữ cục bộ, không chứa secret hoặc thông tin nhận dạng bệnh nhân. Bàn giao cũ không chứng minh code/test còn đúng.
