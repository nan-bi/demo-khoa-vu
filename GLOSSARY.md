# Thuật ngữ dự án mẫu

Tài liệu thống nhất thuật ngữ cho dashboard doanh thu và công cụ chép lời siêu âm. Thuật ngữ kỹ thuật, viết tắt y khoa được giải thích thêm trong [từ điển bàn giao](deliverables/GLOSSARY.md).

## Nhãn mẫu và danh tính

Tên hiển thị sản phẩm giữ “Dashboard Khoa Vú” theo yêu cầu người dùng. Ngoại lệ này không khôi phục tên cơ sở, nhân sự hoặc địa điểm vận hành vào mẫu.

Tổ chức dùng nhãn “Cơ sở mẫu”; các khoa dùng “Khoa Một”, “Khoa Hai”…; địa điểm dùng “Khu vực Một”, “Khu vực Hai”…; người trong dữ liệu mặc định dùng biệt danh số. Các nhãn này không chỉ một cơ sở, khoa, tầng, phòng hoặc nhân sự thật. Một người giữ một biệt danh nhất quán, người khác nhau dùng biệt danh khác nhau. Không suy ra danh tính từ biệt danh.

Mã nghiệp vụ dùng để liên kết dữ liệu vẫn là định danh kỹ thuật. Adapter tương thích chỉ đọc các khóa/nhãn cũ đã có để giữ dữ liệu, không dùng làm ví dụ hoặc nội dung mặc định. File do người dùng nhập giữ nguyên thông tin nguồn để đối soát; việc thay nhãn mẫu không tự sửa dữ liệu vận hành hoặc lịch sử Git.

## Dashboard

### Người tham gia báo cáo

**Quản trị kỹ thuật:** Người chịu trách nhiệm vận hành, quản lý và xử lý phần mềm của Dashboard Khoa Vú.

**Người nhập liệu:** Người chuẩn bị dữ liệu nguồn và điều chỉnh số liệu của một kỳ báo cáo doanh thu.

**Người duyệt báo cáo:** Người chịu trách nhiệm kiểm tra và xác nhận báo cáo doanh thu của một kỳ.

**Người chỉ xem báo cáo:** Người tiếp nhận số liệu báo cáo để theo dõi hoạt động và doanh thu.

### Dữ liệu và kỳ báo cáo

**Service Record — Dòng dịch vụ:** Một dòng nhập từ bảng tính, CSV hoặc bảng OCR, có khoa chỉ định, khoa thực hiện, số lượng và trường giá.

**Department Summary Sheet — Bảng tổng hợp khoa:** Bảng đã tổng hợp theo tháng/tuần, theo bác sĩ hoặc nhóm; không đồng nhất với dòng dịch vụ riêng lẻ.

**Service Catalog — Danh mục dịch vụ:** Danh sách tham chiếu gồm mã, tên, nhóm dịch vụ và giá tham chiếu.

**Service Calculation Memory — Bộ nhớ cách tính:** Quy tắc giá, cách xác định số lượng và đơn giá đã học được áp dụng khi nguồn thiếu công thức hoặc đơn giá; dịch vụ không có trong nguồn tính bằng không, dịch vụ mới hợp lệ được tính theo quy tắc có căn cứ.

**Source File Version — Phiên bản file nguồn:** Mỗi file tải lên là một bộ dữ liệu riêng, không cộng hoặc trộn chéo các file.

**Weekly Sheet — Sheet tuần:** Một sheet ứng với một tuần, được tính độc lập, không tự cộng với sheet tuần khác; so cạnh nhau để xác định kỳ đang làm việc.

**Monthly Roll-Up — Tổng hợp tháng:** Cộng các tuần không chồng kỳ trong tháng được chọn. Khi hai sheet cùng nhận một tuần, cần người dùng chọn trước khi cộng.

**Duplicate Service Quarantine — Vùng đối soát dòng trùng:** Giữ dòng trùng hoặc nghi trùng trong cùng phiên bản nguồn/sheet tuần để kiểm tra; không tự cộng hai lần.

**Ordering Scope — Phạm vi khoa chỉ định:** Chỉ tính dịch vụ do khoa đang theo dõi chỉ định, kể cả khi khoa khác thực hiện.

**Revenue Reconciliation — Đối soát doanh thu:** So số tính từ dòng dịch vụ với số sau giảm/quyết toán nguồn, xác nhận chênh lệch và lý do.

**Workspace Snapshot — Bản chốt dữ liệu:** Bản dữ liệu cố định có số phiên bản tại thời điểm chốt tuần/tháng để báo cáo.

**Giao Ban — Giao ban:** Buổi báo cáo tuần theo lịch nghiệp vụ; xuất số liệu đã xác nhận từ bản chốt ra bảng tính và slide chuẩn.

## Chép lời siêu âm

**Ultrasound Case — Ca siêu âm:** Phiên bác sĩ đọc kết quả, gồm thông tin ca, nội dung chuyên môn và trạng thái hoàn tất.

**Dictation Draft — Bản nháp lời đọc:** Nội dung ca đang thu hoặc chỉnh sửa tại máy trước khi đánh dấu hoàn tất.

**Raw Transcript — Bản chép gốc:** Văn bản máy nhận dạng trả về trước chuẩn hóa thuật ngữ.

**Normalized Transcript — Bản chép chuẩn hóa:** Văn bản sau xử lý thuật ngữ và từ đệm theo quy tắc, giữ phủ định và lời đính chính; vẫn cần bác sĩ kiểm tra.

**Clinician Dictionary — Từ điển chuyên môn:** Tập thuật ngữ giải phẫu, số đo và chỉnh sửa đã xác nhận dùng để chuẩn hóa bản chép gốc.

**Browser Case Store — Kho ca trên trình duyệt:** Tập hợp **Bản nháp lời đọc** và kết quả của **Ca siêu âm** được giữ tại thiết bị sử dụng.

**Local Dictation — Chép lời cục bộ:** Việc chuyển lời đọc của **Ca siêu âm** thành **Bản chép gốc** tại thiết bị sử dụng.
