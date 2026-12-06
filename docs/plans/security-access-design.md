# Thiết kế bảo mật và phân quyền

Trạng thái đang trao đổi với người dùng. Tài liệu ghi yêu cầu đã chốt và các nhánh cần quyết định. Nội dung chưa chốt không phải quyền triển khai.

## Quyết định đã chốt

- Phạm vi buổi trao đổi là bảo mật và phân quyền cho Dashboard Khoa Vú.
- Mỗi người sử dụng có tài khoản riêng. Không chia sẻ tài khoản theo nhóm. Hoạt động nhập, sửa, duyệt và xuất cần truy được người thực hiện.
- Giai đoạn hiện tại chỉ truy cập trên máy đang chạy ứng dụng. Chưa mở truy cập cho các máy khác trong mạng nội bộ.
- Giữ yêu cầu không push lên GitHub trong khi người dùng tiếp tục chỉnh sửa.
- Người đã nhập hoặc sửa số liệu của một kỳ báo cáo doanh thu không được tự duyệt kỳ đó. Quy tắc này áp dụng cả với quản trị viên. Người nhập và người duyệt phải là hai người khác nhau.
- Người chỉ xem báo cáo chỉ thấy số liệu tổng hợp, không thấy họ tên, PID hoặc mã lượt của bệnh nhân. Dữ liệu định danh và dòng gốc chỉ cấp cho người được giao nhập liệu hoặc đối soát.
- Quản trị kỹ thuật chỉ chịu trách nhiệm quản lý và xử lý phần mềm. Người quản lý hoặc duyệt yêu cầu nghiệp vụ phải có kiến thức nghiệp vụ phù hợp. Không đồng nhất quyền quản trị phần mềm với thẩm quyền nghiệp vụ.
- Một người có thể kiêm nhiệm nhập và duyệt nghiệp vụ. Người đó chỉ được duyệt kỳ không tham gia nhập hoặc sửa.

## Các nhánh cần chốt

| Nhánh | Trạng thái | Điều kiện trước khi chốt |
|---|---|---|
| Vai trò và quyền thao tác | Đã chốt nguyên tắc, chưa chốt ma trận chi tiết | Tách quản trị kỹ thuật khỏi thẩm quyền nghiệp vụ |
| Phạm vi dữ liệu được xem | Chưa chốt | Thống nhất vai trò và trách nhiệm |
| Người nhập và người duyệt | Đã chốt phải là hai người khác nhau | Cần đối chiếu cách nhận diện người đã nhập hoặc sửa một kỳ |
| Xem, sửa và duyệt ca siêu âm | Chưa chốt | Thống nhất phạm vi dữ liệu và trách nhiệm |
| Xuất dữ liệu có định danh | Chưa chốt | Thống nhất phạm vi dữ liệu và người nhận |
| Nhật ký, lưu giữ và sao lưu | Chưa chốt | Đối chiếu nơi lưu và loại dữ liệu |

## Cách xác nhận

Đối chiếu mã nguồn để phân biệt hiện trạng với yêu cầu. Mỗi vòng hỏi các quyết định đã đủ thông tin. Ghi nhận câu trả lời khi người dùng chốt. Chỉ chuyển sang triển khai sau khi người dùng xác nhận hai bên đã hiểu thống nhất toàn bộ thiết kế.

## Hiện trạng cần thay đổi

- `backend/server.mjs` trả `getWorkspace(db)` cho request GET workspace đã đăng nhập. `backend/workspace.mjs` đọc toàn bộ payload, không lọc theo người dùng hoặc vai trò. Vì vậy chính sách người chỉ xem nhận số liệu tổng hợp chưa được thực hiện ở API.
- `src/features/speech/results.mjs` dùng một kho `createBrowserSpeechStore()` mặc định. `browser-storage.mjs` dùng tên kho cố định; `SpeechApp.jsx` tạo owner bằng UUID cho phiên chỉnh sửa bản nháp. Owner này không phải tài khoản đăng nhập. Phân chia quyền xem ca theo tài khoản còn cần quyết định và triển khai.
- Nhánh duyệt tại `backend/python/workspace_rules.py` kiểm tra vai trò `admin` hoặc `reviewer`, trạng thái và tính bất biến của bản chốt. Nhánh này chưa đối chiếu người duyệt với người tạo hoặc những người đã nhập, sửa nguồn của báo cáo.
