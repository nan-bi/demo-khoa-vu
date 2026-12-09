# Bảy bảng giao ban trên màn hình

Yêu cầu người dùng ngày 04/12/2026: dùng ba ảnh ghi chú làm bố cục cho bảng và biểu đồ ở **Tổng quan** và **Chi tiết số liệu**. Người dùng xác nhận giữ bộ slide hiện có và chỉ quan tâm cách so sánh, không cố định chỉ tiêu theo con số trên giấy.

## Xem từng bảng

Trong Phần 1, chọn file, sheet và kỳ cần xem. Khối **Số liệu giao ban theo từng bảng** xuất hiện tại Tổng quan và Chi tiết số liệu. Cả bảy bảng hiển thị sẵn liên tiếp theo thứ tự 1–7, không có bộ chọn hoặc nút mở thêm. Biểu đồ và bảng số dùng cùng dữ liệu kỳ đang chọn.

Các bảng 3, 4, 5, 6 và 7 chỉ hiển thị bảng số liệu; đã bỏ biểu đồ thanh. Không lặp ngày trong tiêu đề từng bảng; file/sheet tuần và bộ lọc chung quyết định dữ liệu đang xem. Bảng 4 chỉ còn bác sĩ, lượt khám và tái khám, không hiển thị ngày làm việc hoặc thẻ tổng. Bảng 7 chuyển sang sản lượng và doanh thu theo dịch vụ, có tổng cộng, không chia bác sĩ.

Theo yêu cầu làm gọn giao diện, không hiển thị các hộp ghi chú, đoạn hướng dẫn và chú thích cuối mỗi bảng. Cảnh báo chênh lệch, thiếu tiền hoặc chưa xác định nguồn vẫn xuất hiện khi có lỗi. Các giải thích về đơn vị và cách tính được giữ trong tài liệu này.

Các đoạn giới thiệu dưới tên trang, hướng dẫn lịch, kho dữ liệu, nhập/ghép cột và hộp xuất báo cáo cũng được gỡ. Giữ nhãn trường, đơn vị, nguồn/kỳ, trạng thái khóa và các ghi chú nghiệp vụ do người dùng nhập.

| Bảng | Nội dung | Nguồn và đơn vị |
|---|---|---|
| 1 | Tổng doanh thu, ngoại trú gồm UpSale, SKTQ, chuyên khoa khác, nội trú; hai mốc so sánh | Tiền nguồn, VND. Nhập chỉ tiêu áp dụng cho kỳ và doanh thu tham chiếu. Chưa nhập thì chưa tính tỷ lệ |
| 2 | Tổng SA, X-quang; bệnh lý SA; BI-RADS; khách X-quang trên 40 tuổi | Dịch vụ hoàn thành. Bệnh lý, BI-RADS và tuổi nhập xác nhận theo kỳ |
| 3 | Công việc bác sĩ lâm sàng: SLUT, MRI, MRI sàng lọc, SA vi mạch, SA đàn hồi mô, CEM | Dịch vụ hoàn thành có bác sĩ chỉ định trong nguồn |
| 4 | Lượt khám và tái khám riêng từng bác sĩ | Ưu tiên bảng bác sĩ trong file; tái khám nằm trong lượt khám. Không có cột ngày làm việc |
| 5 | Cận lâm sàng từ Khu vực Một, chuyên khoa khác và SKTQ; chi tiết SA, X-quang, CEM, MRI | Dịch vụ hoàn thành, cùng kỳ |
| 6 | Phẫu thuật và can thiệp | Số dịch vụ hoàn thành theo loại; PHCN giữ riêng |
| 7 | Dịch vụ chẩn đoán hình ảnh và can thiệp: số lượng, tiền trước giảm nguồn, tiền sau giảm đã biết và tổng | Mỗi dòng nguồn được cộng một lần; thiếu tiền được ghi rõ, không suy thành thực thu |

Phần 2 là nguồn tổng hợp doanh thu, không tự trở thành các lượt khám hoặc dịch vụ. Khối bảy bảng vì vậy chỉ dùng Phần 1. Phần 2 dùng màn hình quản trị khoa: dịch vụ/nguồn thu trong kỳ, các biểu đồ so sánh và bảng tổng hợp kỳ hiện sẵn ngay khi chuyển sang, không cần bấm mở khối so sánh. Nếu file chỉ có tổng hợp doanh thu thì giữ đúng bảng nguồn thu, không tự tạo dịch vụ chi tiết.

## So sánh và đối soát

Tỷ lệ đạt = doanh thu kỳ ÷ mốc so sánh × 100. Hai mốc phải có cùng độ dài kỳ, ví dụ chỉ tiêu tuần và trung bình tuần của 6 tháng đầu năm. Không lấy mặc định số ghi trên giấy. Ô trống giữ chưa có dữ liệu; mốc bằng 0 không tính tỷ lệ.

Tổng = ngoại trú gồm UpSale + SKTQ + chuyên khoa khác + nội trú. UpSale được tách để xem trong ngoại trú, không cộng lần nữa vào tổng. MRI hoặc SA vi mạch chưa có dấu UpSale không tự trở thành UpSale. Bảng chi tiết khoản tiền và địa điểm SKTQ lấy số tiền từ nguồn.

Màn hình cảnh báo nếu tổng nguồn lệch các khoản thành phần hoặc còn dòng thiếu tiền. Bảng mới dùng số nguồn của file/kỳ đang chọn, không áp số tiền điều chỉnh thủ công của báo cáo khác. Chưa có đầy đủ chi phí nội trú thì không mô tả là đã trừ giường, dược và vật tư.

Gói `TRONGGOI` không tự trở thành SKTQ. Nguồn được xác định bằng khoa chỉ định hoặc mã nguồn tường minh; dòng chưa rõ giữ ở **Chưa rõ nguồn** và cảnh báo để đối soát.

Một bác sĩ trên dòng nhận đúng số lượng của dòng. Nhiều bác sĩ chỉ dùng phân bổ ghi rõ `Bác sĩ A:2, Bác sĩ B:1`. Phần thiếu hoặc phân bổ vượt lượng được giữ tại **Chưa phân bổ**. Không tự chia đều hoặc đổi tên bác sĩ ngoài danh sách quen thuộc thành chuyên khoa khác.

Các mốc so sánh, chỉ số bệnh lý và tuổi ưu tiên số ghi rõ trong file đúng nguồn/sheet/kỳ. Số 0 được giữ nguyên. Có số nguồn thì hiển thị chỉ đọc và không hỏi bổ sung. Đã bỏ các dòng ghi chú nhỏ tên file/sheet/dòng dưới ô số liệu theo yêu cầu người dùng; metadata nguồn vẫn được giữ trong dữ liệu. Thiếu mới cho nhập tay hoặc chọn không cần; số nhập cục bộ không ghi đè số nguồn. BI-RADS đếm ca có định danh và kết quả đầy đủ; khách X-quang trên 40 tuổi chỉ đếm duy nhất khi có đủ định danh/tuổi hoặc ngày sinh. Không dùng dòng tổng tuần làm hồ sơ khách.

Giữ đúng ngưỡng trong nguồn: `Br ≥5` hiển thị “BI-RADS từ 5 trở lên”, `XQ ≥40t` hiển thị “Khách X-quang từ 40 tuổi”; không đổi thành đúng 5 hoặc trên 40. Hỗ trợ cả chỉ số nằm ngang (nhãn cạnh số) và bảng nhỏ nằm dọc (nhãn phía trên số), không lấy dòng phần trăm bên dưới làm số lượng.

Bảng lượt khám/tái khám ưu tiên bảng bác sĩ ghi rõ trong file; nếu chỉ có dòng dịch vụ thì dùng bác sĩ khám thực hiện, sau đó bác sĩ lâm sàng/chỉ định. Mỗi bác sĩ có dòng riêng, không coi chuỗi nhiều tên là một bác sĩ và không chia đều khi thiếu phân bổ. Bảng bác sĩ nguồn không cộng lần nữa vào dòng tổng chưa phân bổ.

Khối **Sản lượng theo tuần và dịch vụ tổng theo tuần** giữ biểu đồ cột tổng sản lượng mỗi tuần trong file đang chọn. Đã bỏ các biểu đồ so sánh riêng từng dịch vụ qua các tuần theo yêu cầu người dùng. Bảng chi tiết bên dưới vẫn có sản lượng từng dịch vụ/tuần, hai cột Khoa Một chỉ định/thực hiện và tổng. Hai phạm vi có thể giao nhau, không cộng hai cột thành tổng.

Khi đổi kỳ, file hoặc cấu hình giá, màn hình chờ tính xong rồi mới hiện bảng số liệu tương ứng; không đưa kết quả cũ vào kỳ mới hoặc cho chốt khi chưa tính xong. Nếu tính thất bại, giữ thông báo lỗi và nút thử lại. Chỉ có một sheet nguồn thì hiển thị một lựa chọn nguồn, tránh lặp nút chọn cùng dữ liệu. Bảy bảng giao ban và hai phần doanh thu theo khoa/dịch vụ vẫn được giữ.

Phần so sánh độc lập với tuần đang xem ở bảy bảng phía trên, không gộp nhiều file. Nguồn các tuần qua validation Python, loại dòng bị loại/không hợp lệ trước khi cộng. Hai sheet tổng hợp cùng tuần không cộng đôi: ưu tiên sheet tuần đang chọn; nếu chưa xác định được một bản duy nhất thì cảnh báo và chưa cộng tuần đó. Dòng SUMMARY-/WK- dùng tuần nguồn; dòng chi tiết dùng ngày hoàn thành theo giờ Việt Nam để xác định tuần thứ hai–chủ nhật. Dòng hủy/ngoài snapshot và tổng tiền nội trú không được tính thành sản lượng dịch vụ. Chọn cột tổng mở đúng các dòng đóng góp của tuần đó, kể cả tuần khác với bộ lọc chính. Các bản nhập cũ không giữ bảng bổ sung cần đọc lại file gốc để có thêm các chỉ số này.

Trong so sánh dịch vụ, mã tạm `DV-` do thiếu mã gốc chỉ đối chiếu với mã nguồn khi tên dịch vụ trùng đầy đủ và chỉ có một mã nguồn phù hợp trong file. Nếu cùng tên có nhiều mã nguồn, giữ riêng. Việc đối chiếu chỉ áp dụng cho biểu đồ/bảng so sánh, không sửa mã hoặc dữ liệu đã lưu; mở chi tiết vẫn truy đúng mã gốc từng tuần.

Để sửa dữ liệu nguồn, nhập file hoặc đổi đơn giá khi đang có báo cáo, người có quyền nhập chọn **Mở lại nhập liệu**. Ứng dụng lưu nguyên báo cáo hiện tại vào lịch sử rồi mở vùng làm việc để sửa. Backend kiểm tra quyền, phiên bản và bản lưu phải khớp hoàn toàn; không cho kết hợp sửa nguồn trong thao tác mở khóa. Báo cáo lưu được xem tại Lịch sử thao tác; bản đã duyệt vẫn xuất được như trước. Mã liên kết/nguồn cố định và các tổng tự tính giữ cách hoạt động hiện có.

## Bổ sung dịch vụ trong tuần

Chọn **Bổ sung dịch vụ** ở đầu khối bảy bảng hoặc trong lựa chọn nhập bổ sung của ô còn thiếu. Form cho nhập mã, tên dịch vụ, đơn giá VND và số lượng, có thành tiền xem trước và lựa chọn khoa chỉ định/thực hiện. Chọn mã đã có sẽ điền thông tin danh mục để kiểm tra; mã mới được thêm vào danh mục với nhóm **Dịch vụ khác**. Đơn giá xác nhận chỉ áp dụng cho dòng bổ sung đó, không đổi giá của các dòng cũ.

Chỉ người có quyền nhập và nguồn chưa chốt được lưu, trong một tuần và một sheet/file cụ thể. Lưu thành công cộng vào doanh thu trước giảm, sản lượng và các bảng/biểu đồ của đúng tuần. Dịch vụ bổ sung là số tổng hợp tuần, không phải hồ sơ người bệnh hay số liệu từng ngày. Giá trị sau giảm giữ chưa biết khi chưa được cung cấp. Mốc chỉ tiêu/tham chiếu hoặc chỉ số bệnh lý còn thiếu vẫn là thông tin riêng, không suy ra từ dịch vụ bổ sung.

Backend tính và kiểm chứng lại thành tiền, nguồn, phiên bản và lịch sử; chặn lưu lặp cùng lần bổ sung hoặc cùng nội dung, chặn kỳ đã đổi và nguồn đang khóa. Dữ liệu file đã có và các tuần/file khác giữ nguyên. Các dòng có dấu nguồn bổ sung để truy lại trong kho dữ liệu và lịch sử.

## Bộ slide được giữ nguyên

Mục **Báo cáo giao ban** tiếp tục dùng mẫu 22 mục và Excel 6 sheet hiện có. Không đổi sang bộ 7 slide, không thêm lựa chọn xuất 7 slide. Các sửa lỗi tổng hợp dữ liệu áp dụng chung cho bảng mới và báo cáo hiện có.

`standardGiaoBanModel.mjs` tổng hợp dữ liệu báo cáo. `briefingTables.mjs` tạo biểu đồ/bảng từ kết quả đó, `BriefingTablesDashboard.jsx` đặt bộ lọc nguồn/kỳ, `BriefingTables.jsx` hiển thị. `useGiaoBanOps.mjs` giữ cấu hình hiện có để chuyển trang không mất số nhập. Không đổi kiến trúc xuất file Python.

Số khách duy nhất, thời lượng can thiệp, chỉ định chưa thực hiện và doanh thu nội trú sau trừ chi phí cần trường nguồn/quy tắc xác nhận tương ứng. Các bảng ghi rõ đơn vị dịch vụ hoàn thành để tránh đồng nhất với các chỉ số này.

Kiểm chứng bằng dữ liệu giả lập: `node --test tests/standardGiaoBan.test.mjs tests/meetingExport.test.mjs`, `npm run test:all`, `npm run check:dependencies`, `npm run build` và kiểm tra giao diện trên trình duyệt.

Ngày 09/12/2026, người dùng yêu cầu thêm phần còn thiếu từ giấy, xác nhận chỉ bổ sung dashboard và giữ bộ xuất. Khối bảng cũ mô tả ở trên được giữ nguyên; phần biểu đồ, ngày làm việc và bác sĩ CĐHA mới nằm sau khối cũ. Xem [bổ sung giao ban theo ghi chú](37-BO-SUNG-GIAO-BAN-THEO-GHI-CHU.md) để biết nguồn, đơn vị và giới hạn.

Người dùng làm rõ tiếp trong ngày: tên bác sĩ và mã/tên dịch vụ trên dashboard phải lấy từ file của từng tuần, không giữ danh sách mẫu. Vì vậy các bảng chuyên môn 3, 5, 6, 7 dùng các hàng/cột dịch vụ có trong kỳ từ `sourceServiceTables.mjs`; cấu trúc khối, cách tính và bộ xuất giữ riêng. Không mang bác sĩ từ cấu hình ngày làm việc cũ vào tuần/file không có người đó.
