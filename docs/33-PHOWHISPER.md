# PhoWhisper trong dashboard Khoa Một

## Cấu hình

Dùng mô hình tiếng Việt chính thức từ VinAIResearch: https://github.com/VinAIResearch/PhoWhisper (BSD-3-Clause; giấy phép tại PhoWhisper-LICENSE.txt). Mặc định mới: `vinai/PhoWhisper-small`, 244 triệu tham số, chuyển CTranslate2 INT8 CPU. Revision cố định trong `scripts/speech-models.json`; không tải mã Python từ repository model hoặc dùng trust_remote_code. Máy kiểm tra có khoảng 8 GB RAM, Intel Iris Xe; chưa chọn medium/large vì cần đo thêm tài nguyên và độ trễ.

PhoWhisper là nhận dạng lời nói tiếng Việt thành văn bản, không dịch sang ngôn ngữ khác. Benchmark tiếng Việt công bố của VinAI không phải kết quả kiểm định giọng bác sĩ hoặc thuật ngữ siêu âm vú.

## Cách dùng

Chỉ còn một launcher `scripts/runtime/start-dashboard-speech.mjs`. Cổng mặc định 4180, có thể đổi bằng `CLINIC_PORT`; thiếu model hoặc tắt local AI thì chỉ nhập tay, không bật cloud. Các script đo HTTP tại `scripts/eval/` dùng proxy local 4180 với `CLINIC_EVAL_COOKIE` và `CLINIC_EVAL_CSRF` của phiên thử nghiệm được phép dùng. Có thể đặt `CLINIC_EVAL_ORIGIN` cho origin HTTP loopback khác; không dùng cookie tài khoản vận hành, không ghi giá trị token vào code/docs/log. Công cụ chặn đích ngoài máy và chuyển hướng HTTP; benchmark chỉ in thời gian/chất lượng ra terminal, kết quả đầy đủ giữ cục bộ.

1. Cài lần đầu bằng CAI-DAT-SPEECH.cmd (Internet để tải model/thư viện).
2. Mở CHAY-DASHBOARD-SPEECH.cmd để chạy dashboard 4180 và model loopback 4181; đóng cửa sổ chạy cũ nếu báo trùng cổng. Đăng nhập dashboard trước khi nhận dạng; cổng preview 4173 không còn proxy speech.
3. Trên dashboard, mở Đọc kết quả siêu âm và bấm Bắt đầu, cấp quyền micro. Thông báo hiển thị model đang thực sự nạp.
4. Chữ đang nhận cập nhật với beam1. Khi hết câu hoặc bấm Dừng, câu cuối được giải mã beam5, temperature0, tiếng Việt, task transcribe. Bản đang hiện có thể thay đổi sau khi đủ ngữ cảnh.
5. Nghe và soát kỹ bên trái/phải, phủ định, số đo, đơn vị và BI-RADS trước khi hoàn thành ca. Không có bước AI tự thêm bệnh lý, kết luận hay sửa số đo.

## Dữ liệu và nơi lưu

Âm thanh gửi qua loopback local, xử lý trong RAM; không gửi dịch vụ cloud, không ghi audio/transcript vào log server. Ca/bản nháp vẫn lưu IndexedDB tại origin4173 hiện có; thay model không di chuyển/xóa dữ liệu trình duyệt hoặc SQLite báo cáo. Không thay bố cục dashboard, công thức doanh thu hoặc phân loại dịch vụ.

Runtime chỉ nạp model có sẵn với READY khớp repository/revision; thiếu model phải cài, không âm thầm thay bằng model khác. Base đã cài vẫn giữ nguyên. Để dùng base trong một phiên PowerShell: `$env:VU_SPEECH_MODEL='base'; node scripts/runtime/start-dashboard-speech.mjs` (cần dừng dashboard/model đang chạy trước). Xóa biến để trở lại mặc định small. Không cần thay code.

## Kiểm chứng

- Kiểm thử tách cờ preview/final, giải mã vi/transcribe, bảo toàn văn bản gốc, kiểm tra WAV, revision cố định và giữ luồng retry/lưu ca.
- Bộ so sánh `scripts/compare-phowhisper.py` dùng cùng WAV tổng hợp đã có, không dùng dữ liệu bệnh nhân, không dùng làm huấn luyện. So cấu hình cũ base/beam1 với small/beam5; vì hai yếu tố cùng đổi nên không quy mọi cải thiện riêng cho model.
- Chưa được kết luận chính xác nhất hoặc đạt sai số <0,05% cho speech. Cần tập thu giọng bác sĩ thật được nghe và duyệt nhãn độc lập; WER/CER và độ đúng số đo/phủ định/bên tổn thương phải đánh giá riêng.

## Kết quả chạy ngày 18/11/2026

Cùng 9 WAV: 6 câu sạch, 2 câu có tiếng quạt SNR10 và 1 đoạn im lặng; một giọng tổng hợp, nhãn chưa được nghe duyệt. Không phải kiểm định lâm sàng và không dùng để huấn luyện.

| Cấu hình | WER | CER | Tổng thời gian suy luận 9 WAV | Im lặng sinh chữ |
|---|---:|---:|---:|---:|
| PhoWhisper-base INT8, beam1 | 26.73% | 14.07% | 6.272s | 0/1 |
| PhoWhisper-small INT8, beam5 | 19.80% | 10.09% | 17.705s | 0/1 |

WER/CER đã chuẩn Unicode/chữ thường/bỏ dấu câu, chưa quy đổi toàn bộ số viết bằng chữ, từ viết tắt hoặc đơn vị. Nhận dạng còn sai; cải thiện trung bình không đảm bảo mọi ca đều tốt hơn. Tổng thời gian gồm khởi động suy luận đầu, không phải độ trễ micro trực tiếp. Vì model và beam cùng thay đổi nên đây là so sánh hai cấu hình hoàn chỉnh.

Bản kết quả từng câu: [phowhisper-comparison.json](phowhisper-comparison.json). Trọng số nguồn đã kiểm SHA256 theo metadata LFS của revision VinAI; model INT8 local có SHA256:

`25c9e77010ce22372d6c12831d2f33fb1a86bdceb9fa9cd41f4596fd37b71db1`

Kiểm chứng: 268 kiểm thử Node, 64 kiểm thử Python đạt; build đạt (cảnh báo dung lượng chunk hiện hữu). HTTP thật qua4173 đạt preview/final, model/revision, im lặng; chặn origin lạ, thiếu khóa4181, WAV sai, dung lượng quá mức và route lạ. Dashboard4180 health OK. Chưa thu giọng micro bác sĩ thật trong lượt này. Giao diện/bản nháp/ca IndexedDB và cơ sở dữ liệu vận hành giữ nguyên.


## Bảo toàn lời đọc tiếng Việt — 05/12/2026

- Giữ nguyên lời đính chính “à không”, “ờ không” và báo cần soát lại; không xóa phủ định như từ đệm.
- Cụm số ghép/thập phân được giữ nguyên nếu không thể chuẩn hóa toàn bộ: “mười hai mm”, “một phẩy năm mm” không bị đổi một phần thành “mười 2 mm”, “một phẩy 5 mm”. Số đơn vẫn có thể chuẩn hóa và có ghi nhận thay đổi.
- Centilít chuẩn hóa thành `cl`, mililít thành `ml`; không đổi giá trị thể tích. Đơn vị chỉ khớp toàn từ; ký hiệu nhân nhận cả chữ hoa và chữ thường.
- Tín hiệu giải mã kém luôn giữ mức cảnh báo thấp dù hậu xử lý cũng có cờ cảnh báo. Trường `confidence` là chỉ báo theo quy tắc, chưa được hiệu chuẩn và không phải tỷ lệ từ chép đúng.

Ứng dụng vẫn nhận lời đọc tiếng Việt tự do; không yêu cầu mã câu hoặc kịch bản chuẩn khi sử dụng. Phép đo độ đúng cần bản chép chuẩn độc lập tương ứng với âm thanh. Không có cấu hình cố định nào bảo đảm luôn trên 90% với mọi giọng, tiếng ồn, đoạn mất tiếng hoặc người nói chồng nhau.


### Chia đoạn và phiên nhận dạng

Bản local chốt đoạn khi có khoảng ngắt 900 ms hoặc đủ 24 giây, thay cho 450 ms/8 giây để giữ thêm ngữ cảnh. Chữ xem trước vẫn cập nhật từ 1,2 giây; bấm Dừng vẫn chép nốt đuôi âm thanh. Model small INT8, beam xem trước/chốt 1/5, tiếng Việt và chế độ transcribe giữ nguyên. Đoạn chốt vẫn nằm trong giới hạn 30 giây của server.

Chính sách bảo mật hiện tại đã gỡ mã Cloud STT/TTS và các test chỉ dành cho recognizer đó. Chỉ nhận dạng local hoặc nhập tay; không tự chuyển âm thanh sang dịch vụ khác. Kiểm tra phụ thuộc chặn việc thêm lại API speech trình duyệt có thể dùng dịch vụ ngoài. Test local vẫn kiểm tra chốt/xem trước, chép nốt đuôi âm thanh, retry và lời tự sửa. Mỗi POST WAV qua proxy dashboard phải có phiên đăng nhập và CSRF hợp lệ.

### Số đo đối chiếu ngày 05/12/2026

Bộ người dùng xác nhận là giả lập và đã kiểm chứng có 104 file âm thanh. Ghép được 56 cặp rõ ràng với CSV lời chuẩn, tổng khoảng 18,8 phút, thuộc 4 nhóm thu; 48 file thiếu cặp ghép rõ ràng chưa được tính. Giữ riêng 18 ca trước giải mã; dùng 38 ca để chọn cấu hình và cố định lựa chọn trước khi đọc kết quả 18 ca này. Không huấn luyện lại model.

| Phần dữ liệu | Số cặp | Đúng từ trước sửa | Đúng từ sau sửa |
|---|---:|---:|---:|
| Chọn phương án | 38 | 72.46% | 83.60% |
| Giữ riêng | 18 | 68.19% | 82.42% |
| Toàn bộ cặp đã ghép | 56 | 71.15% | 83.24% |

Độ đúng từ = `100 × (1 − tổng khoảng cách sửa từ / tổng số từ chuẩn)`. Chuẩn hóa Unicode NFC, chữ thường và bỏ dấu câu; chưa quy đồng toàn bộ số viết bằng chữ, chữ số, từ viết tắt hoặc đơn vị. Đối chiếu với `spoken_text`, không dùng văn bản báo cáo đã biên tập làm đáp án. Điểm không phải tỷ lệ ca lâm sàng hoàn toàn đúng và không bảo đảm từng file đạt mức trung bình.

Trên 18 ca giữ riêng, WER giảm 31,81% → 17,58%; nhóm mốc từ khai báo chưa khớp giảm 67 → 59. Hai đoạn đối chứng im lặng/nhiễu giả lập không sinh chữ ở cả hai phiên bản. Mốc từ chỉ báo cần đối chiếu, không xác định đầy đủ mọi lỗi số đo/phủ định/bên tổn thương. Kết quả **chưa đạt 90%**.

Phép thử giải mã file cục bộ, dùng ranh giới đoạn từ chunker JS thật và cùng tiền xử lý/giải mã/hậu xử lý của server; không mô phỏng đầy đủ DSP micro trình duyệt, hạ tầng Cloud hay tải phiên trực tiếp dài. Nhãn được người dùng xác nhận; lượt này chưa nghe duyệt độc lập từng cặp. Quy tắc hậu xử lý cũ đã tham chiếu bộ ghi âm này từ trước, nên 18 ca giữ riêng chỉ phục vụ lựa chọn cấu hình trong lượt này, chưa phải tập kiểm định độc lập bên ngoài. Không suy rộng thành chất lượng lâm sàng hoặc mức luôn trên 90% với mọi âm thanh.

Audio, lời chuẩn và kết quả từng ca giữ cục bộ trong thư mục bị Git ignore; chỉ công bố số đo tổng hợp. Bộ đánh giá cũ ngày 18/11 không bị ghi đè.
