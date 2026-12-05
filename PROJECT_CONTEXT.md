# Bối cảnh dự án Khoa Một

Chủ sở hữu: BA. Agent đề xuất sửa, BA duyệt nội dung nghiệp vụ. Bản khởi tạo ngày 04/12/2026 tổng hợp README, glossary và mã liên quan; **BA cần rà soát trước khi coi tiêu chí dưới đây là nghiệm thu nghiệp vụ chính thức**. Quy tắc làm việc của agent đã được người dùng chốt trong `docs/plans/agent-guidance-design.md`.

## Mục tiêu và người dùng

Hỗ trợ bác sĩ, nhân viên điều phối và quản trị Khoa Một nhập dữ liệu dịch vụ, kiểm tra cách tính, so sánh kỳ và xuất báo cáo; hỗ trợ bác sĩ ghi, soát và lưu lời đọc siêu âm bằng Vú Voice.

## Phạm vi hiện có cần BA xác nhận

- **Phần 1 — Chi tiết dịch vụ:** tính từ dòng dịch vụ, số lượng, giá và quy tắc phân bổ có căn cứ; phạm vi khoa chỉ định/khoa thực hiện theo lựa chọn nghiệp vụ.
- **Phần 2 — Tổng hợp của khoa:** báo cáo theo năm nguồn doanh thu, chỉ tiêu và tăng trưởng. Dữ liệu tổng hợp không tự trở thành số lượng dịch vụ đã làm.
- Nhập file nhận diện theo nội dung và đề xuất kho nhận; người dùng được đổi kho ở bước xem trước. Chỉ lưu khi xác nhận; tên file không đủ để xác định loại dữ liệu.
- File nguồn được quản lý độc lập; thay file/kiểm tra trùng đúng kho đích. Sheet tuần xem riêng; gộp tháng tránh cộng đôi kỳ trùng.
- Thiếu căn cứ thì giữ trạng thái chưa biết; tiền/số lượng thực sự bằng 0 vẫn là giá trị hợp lệ. Không suy ra bảng giá bệnh viện từ fixture hoặc giá học chưa được xác nhận.
- Cách tính phải truy về nguồn. Thành tiền nguồn, số lượng nhân đơn giá và số sau giảm là các khái niệm riêng; không dựng phép trừ thuốc/vật tư khi thiếu dữ liệu gốc.
- Dòng trùng/nghi trùng cần đối soát trước khi cộng. Báo cáo xác nhận giữ dấu vết nguồn, kỳ và thay đổi.
- Vú Voice hỗ trợ thu, chép, sửa, lưu bản nháp/kết quả; bác sĩ soát bên vú, số đo/đơn vị, phủ định và BI-RADS. Kết quả nhận dạng chưa tự trở thành hồ sơ đã ký.

## Giới hạn và câu hỏi BA cần giải quyết

- Công cụ chưa tự xác lập bảng giá bệnh viện, thực thu kế toán, tích hợp HIS/EMR hoặc chữ ký số. Dùng lâm sàng cần quy trình xác nhận riêng.
- Code hiện có chế độ nhận dạng bằng dịch vụ trình duyệt và chế độ local. Cần BA/bảo mật xác nhận chính sách sử dụng; lọc định danh trong payload không chứng minh âm thanh không chứa thông tin nhạy cảm. Tác vụ tài liệu này không cấp quyền bật hoặc thử dịch vụ cloud.
- Không đồng nhất dữ liệu tổng hợp Phần 2 với doanh thu đủ điều kiện ghi nhận hoặc số dịch vụ hoàn thành nếu chưa có định nghĩa nguồn.
- Khi code, glossary và yêu cầu khác nhau, ghi sai khác để BA chốt; không tự sửa context để hợp thức hóa code.

## Tiêu chí nghiệm thu dự thảo

1. Nhập chỉ ghi sau xác nhận, đúng kho đã chọn và không đổi kho còn lại.
2. Tổng/chi tiết dùng cùng phạm vi và kỳ, giải thích được các khoản cộng từ nguồn.
3. Tách thiếu dữ liệu với số 0; không sinh số lượng dịch vụ từ số dòng tổng hợp.
4. Đối soát trùng trước khi chốt; gộp kỳ không cộng đôi tuần.
5. Speech có bước bác sĩ kiểm tra; nơi lưu và giới hạn bảo mật mô tả đúng hiện trạng.

BA bổ sung người nghiệm thu, fixture giả lập được duyệt và bằng chứng từng tiêu chí trước khi chấp nhận phát hành. Thuật ngữ: [GLOSSARY.md](GLOSSARY.md). Hiện trạng kỹ thuật: [ARCHITECTURE.md](ARCHITECTURE.md).

## Nhãn trong bản phân phối

Theo yêu cầu ẩn danh, nội dung mặc định dùng nhãn khoa/khu vực mẫu và biệt danh nhân sự dạng số. Đây là cách trình bày dữ liệu thử nghiệm, không thay định nghĩa y khoa, mã liên kết hoặc quy tắc tính. Dữ liệu nguồn người dùng nhập và bản chốt có sẵn không bị thay tên tự động; cần quy trình ẩn danh riêng trước khi chia sẻ.
