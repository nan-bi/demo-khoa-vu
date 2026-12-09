# Bảng và biểu đồ bổ sung theo ghi chú giao ban

Yêu cầu ngày 09/12/2026: chỉ thêm phần còn thiếu từ ba ảnh ghi chú vào dashboard. Người dùng xác nhận giữ nguyên bộ xuất hiện tại, không thêm bộ xuất bảy slide. Ghi chú mục 6 mô tả cách làm; cách tính dùng Excel hiện có, không phải công thức mới cần suy đoán.

## Phạm vi bổ sung

Khối **Biểu đồ và bảng bổ sung theo ghi chú giao ban** nằm sau bảy bảng hiện có tại Tổng quan và Chi tiết số liệu của Phần 1. Không thay bảng cũ, tên mục, thao tác hoặc bộ xuất PowerPoint/Excel. Phần 2 vẫn là nguồn doanh thu tổng hợp riêng.

| Mục trong giấy | Phần bổ sung |
|---|---|
| 1. Doanh thu tổng | Biểu đồ bốn nguồn doanh thu. UpSale đã nằm trong ngoại trú, không cộng thêm. Mốc so sánh tiếp tục nhập/đọc tại bảng cũ, không cố định theo số trên giấy |
| 2. Siêu âm và X-quang | Biểu đồ chỉ số bệnh lý, BI-RADS và tuổi đúng ngưỡng nguồn; bảng/biểu đồ SKTQ và UpSale theo nơi thực hiện có trong dữ liệu |
| 3. Bác sĩ lâm sàng | Bảng dịch vụ và biểu đồ tổng sản lượng theo bác sĩ chỉ định, dùng tên bác sĩ và dịch vụ từ file của kỳ |
| 4. Khám và tái khám | Biểu đồ hai chỉ số riêng; bảng ngày làm việc ưu tiên nguồn và ô bổ sung phần thiếu |
| 5. Cận lâm sàng | Biểu đồ từng dịch vụ có trong file theo nguồn chỉ định, không cố định danh sách kỹ thuật |
| 6. Phẫu thuật/can thiệp | Chi tiết mã/tên, số lượng, tiền trước giảm đang có và dòng Excel. Biểu đồ dùng số lượng nguồn, không suy thời lượng hoặc số người duy nhất |
| 7. Bác sĩ CĐHA | Bảng dịch vụ và biểu đồ tổng sản lượng theo bác sĩ thực hiện có phân bổ trong nguồn, không dùng danh sách bác sĩ hoặc dịch vụ mẫu |

## Danh sách theo từng file và tuần

Người dùng chốt thêm ngày 09/12/2026: chỉ cố định cách tính và cấu trúc trình bày. Tên bác sĩ, mã/tên dịch vụ, số hàng và các cột dịch vụ được tạo từ dữ liệu của đúng file/sheet/kỳ đang chọn. Đổi tuần hoặc file phải thay toàn bộ danh sách tương ứng. Cấu hình ngày làm việc đã lưu không được thêm lại bác sĩ vắng trong nguồn hiện tại.

Quy tắc này áp dụng cho cả các bảng chuyên môn cũ trên dashboard và khối bổ sung. `sourceServiceTables.mjs` tạo ma trận bác sĩ/dịch vụ và bảng nguồn, can thiệp, tiền theo dịch vụ. Tên nguồn được giữ; cùng tên nhưng khác mã có mã bên cạnh để phân biệt. Mã mới được tiếp nhận theo nhóm nghiệp vụ và dữ liệu phân bổ trong nguồn, không cần thêm tên dịch vụ vào giao diện. Dòng chưa đủ căn cứ phân loại không tự trở thành thủ thuật hay số ca.

Các bộ xuất hiện tại vẫn được giữ theo yêu cầu trước. Model tương thích của bộ xuất không được dùng làm danh sách bác sĩ/dịch vụ mặc định cho bảng dashboard.

## Cách đọc bảng trên màn hình

Người dùng yêu cầu đổi các thanh ngang khó đọc sang bảng như Excel. Phần bổ sung dùng bảng có đường kẻ ô, hàng xen màu, tên ở cột đầu được giữ khi cuộn ngang và số căn phải. Mỗi nguồn so sánh có tiêu đề cột riêng; số nhỏ vẫn đọc được khi cùng bảng có giá trị lớn. Tên dài được xuống dòng. Số 0 giữ nguyên, số thiếu ghi chưa có dữ liệu. Các bảng trùng hoàn toàn số liệu chỉ hiển thị một lần. Cách tính, bộ lọc tuần/file và các bộ xuất không đổi.

## Cách giữ đúng số liệu

- File, sheet và kỳ dùng chung bộ lọc với các bảng đang có. Ngày làm việc nhập bổ sung được lưu riêng theo khóa file/sheet/kỳ, không lấy lịch mẫu hoặc ghi vào workbook.
- Số 0 có nguồn vẫn là 0. Chưa có dữ liệu hoặc có xung đột thì giữ chưa xác định, không vẽ thành số 0. Chỉ số BI-RADS từ 5 trở lên và X-quang từ 40 tuổi giữ đúng ngưỡng nếu nguồn có chỉ số đó.
- Nguồn tổng hợp dịch vụ không tự trở thành lượt khám/tái khám từng bác sĩ. Chưa đọc được bảng bác sĩ tương ứng thì biểu đồ mới để thiếu. Tái khám là một phần của lượt khám, hai cột không cộng với nhau.
- Biểu đồ chuyên môn đếm đơn vị dịch vụ hoàn thành. Mỗi dịch vụ giữ một cột hoặc hạng mục theo mã/tên nguồn, không bị đổi thành tên nhóm cố định. Thủ thuật có hướng dẫn siêu âm không tự cộng thêm một dịch vụ siêu âm.
- Mục 6 mới không cộng xét nghiệm tế bào/mô bệnh học hoặc PHCN vào can thiệp. Các loại sinh thiết giữ nguyên mã/tên nguồn, không gộp mọi tên có chữ sinh thiết thành CNB. Đây là bảng bổ sung riêng; không sửa số đã hiển thị ở bảng cũ hoặc trong bộ xuất.
- Phân bổ bác sĩ dùng số ghi rõ trong nguồn. Nhiều tên thiếu số hoặc phân bổ vượt tổng giữ **Chưa phân bổ**, không chia đều. Không gán bác sĩ chỉ định thành bác sĩ CĐHA.
- Tiền là giá trị trước giảm đang có sau bước đọc/tính nguồn của ứng dụng. Không suy thành thực thu hoặc tự trừ chi phí. Thiếu tiền thì chỉ nêu phần đã biết và số dòng thiếu. Đối chiếu công thức Excel được thực hiện ở chế độ chỉ đọc, không sửa workbook hoặc tự nhập lại dữ liệu.

Các sai khác đã tồn tại trong dữ liệu/bộ đọc cũ không tự được sửa bằng biểu đồ. Cần đối soát riêng trước khi xác nhận báo cáo; khối mới không phải chứng nhận rằng mọi chỉ số của file đều đã đúng.

## Điểm đọc code và kiểm chứng

`sourceServiceTables.mjs` tạo các bảng có danh sách lấy từ nguồn. `paperBriefingSupplement.mjs` tạo phần bổ sung từ cùng bảng nguồn, kết quả báo cáo và chỉ số chuyên môn. `PaperBriefingSupplement.jsx` hiển thị bảng/biểu đồ và ô ngày làm việc. `BriefingTablesDashboard.jsx` truyền bảng nguồn cho cả khối cũ và khối bổ sung. Hàm phân bổ `parseDoctorCounts` dùng chung với model hiện có, không đổi cách hoạt động.

Kiểm thử bằng dữ liệu giả lập tại `tests/paperBriefingSupplement.test.mjs` và `tests/sourceServiceTables.test.mjs`, gồm đổi tuần/file với tên bác sĩ và mã/tên dịch vụ mới. Kiểm tra tương thích bằng `tests/standardGiaoBan.test.mjs`, `tests/revenuePanels.test.mjs`; chạy toàn bộ Node/Python, build và kiểm tra phụ thuộc trước khi bàn giao. Kiểm tra giao diện ở dashboard local; không ghi dữ liệu vận hành khi thử.
