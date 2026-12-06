# Doanh thu các khoa và tất cả dịch vụ

Ngày cập nhật: 04/12/2026.

## Cách xem

Mở Tổng quan hoặc Báo cáo giao ban, chọn kỳ báo cáo. Phần doanh thu chỉ hiển thị hai bảng: **Doanh thu theo khoa** và **Doanh thu theo dịch vụ**. Các bảng dùng dòng hoàn thành, đủ điều kiện trong kỳ, thuộc mọi khoa có trong dữ liệu nguồn. Các dịch vụ như sinh thiết, xét nghiệm, can thiệp được tính khi có danh mục và giá hợp lệ.

Bảng khoa tổng hợp theo nơi thực hiện; bảng dịch vụ giữ đơn giá, số lượng, hình thức lẻ/gói và cách tính. Mỗi phần có một biểu đồ và một bảng, không lặp danh sách dịch vụ ở khối khác. Theo yêu cầu mới, đã bỏ hai thanh tiêu đề/công cụ: không có dropdown lọc khoa, ô tìm dịch vụ và nút Xuất Excel tại hai khối này. Bấm tên khoa hoặc cột để xem dòng nguồn.

Hai bảng hiển thị toàn bộ khoa trong nguồn/kỳ đã chọn. Các góc nhìn khoa chỉ định, luồng liên khoa và nhóm giá vẫn được giữ trong dữ liệu tính toán/bản chốt và các sheet xuất, không dựng thành nhiều bảng lặp trên màn hình. Chức năng xuất báo cáo ở mục Báo cáo giao ban giữ nguyên. Chi tiết doanh thu riêng Khoa Một của bản chốt được thu gọn, chỉ mở khi cần đối chiếu với toàn khoa.

## Nguyên tắc tính

- Cùng một dòng chỉ cộng một lần trong tổng. Các bảng khoa chỉ định và khoa thực hiện phân tích cùng nguồn, không cộng hai bảng với nhau.
- Giữ bốn luồng riêng: Vú tại Vú, Khoa Một chỉ định ra ngoài, khoa khác chuyển về Vú, và dịch vụ hoàn toàn của khoa khác.
- Giá nhân số lượng, làm tròn nửa lên theo từng dòng nguồn rồi cộng, dùng bộ tính PRICE-QTY-2. Giá lẻ và giá phân bổ từng gói giữ riêng; không cộng lại giá bán gói cha.
- Thiếu giá hoặc chưa xác nhận khoa phòng phải đối soát; không tự gán giá bằng 0 hay tự suy khoa từ tên dịch vụ. Tổng đủ giá chưa phải tiền thực thu.
- Không gộp hoặc xóa dịch vụ chỉ vì trùng PID. Quy tắc định danh và cảnh báo đã có tiếp tục áp dụng.
- Phần chỉ tiêu giao ban riêng Khoa Một vẫn giữ phạm vi Khoa Một chỉ định. Khối toàn bộ khoa có nhãn phạm vi riêng để người xem phân biệt.

## Bản chốt và xuất báo cáo

Bản chốt mới giữ cả dữ liệu mọi khoa và cấu hình giá tại thời điểm chốt. Backend tính lại từ nguồn, không tin tổng tiền do trình duyệt gửi. Thay bộ lọc trên màn hình không làm thay đổi nguồn của bản chốt. Bản báo cáo cũ không bị viết lại; nếu chưa có dữ liệu chốt toàn khoa, màn hình ghi rõ đang xem dữ liệu hiện tại.

Excel của bản chốt mới bổ sung DT_KHOA_CHI_DINH, DT_KHOA_THUC_HIEN, DT_NHOM_GIA, DT_TAT_CA_DICH_VU. Mẫu DATA_KHOAVU hiện có được giữ. PowerPoint bổ sung các trang phân tích tương ứng. Các phần xuất cùng dùng dữ liệu chốt toàn khoa.

## Kiểm chứng

Các kiểm thử nghiệp vụ kiểm tra khớp tổng giữa các cách phân nhóm, dịch vụ ngoài Khoa Một, giá gói khác, thiếu giá, khoa chưa xác nhận, PID lặp, bản chốt và xuất Excel/PowerPoint. Backend từ chối tổng tiền giả và sửa dữ liệu chốt. Test `tests/revenuePanels.test.mjs` kiểm tra màn hình chỉ có hai bảng, bảng đầu là tổng hợp theo khoa và bảng sau là dịch vụ, không có dãy tab lặp.

Kiểm tra trình duyệt trên SQLite trong bộ nhớ: 5 dòng thử, tổng 1.500 VND; riêng Khoa Một chỉ định 800 VND. Lọc Nội khoa cho 400 VND; tải lại bản chốt vẫn giữ tổng toàn khoa 1.500 VND. Console không có lỗi. Đây là dữ liệu kiểm thử kỹ thuật, không phải doanh thu vận hành hoặc chứng nhận sai số thực tế dưới 0,05%.

Ảnh kiểm tra bằng dữ liệu thử (tệp minh họa cũ chỉ giữ local)
