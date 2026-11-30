# Kiểm thử speech từ bộ kết quả phòng siêu âm · 18/11/2026

**Bộ âm thanh tổng hợp, chưa phải bản thu giọng bác sĩ. Chưa kết luận độ chính xác lâm sàng.**

Nguồn 65 ca văn bản; tạo 89 WAV, 18.47 phút: 65 sạch, 10 nhanh, 10 tiếng quạt SNR10, 4 đoạn không lời. Một giọng Piper VAIS1000 có sẵn, không gửi dữ liệu ra ngoài. Dùng spoken_text làm reference; không chấm với target_text đã biên tập.

Chia cố định theo mã ca trước suy luận: 20 ca phát triển + 2 control; giữ riêng 45 ca (65 WAV kể cả biến thể) + 2 control. Các bản nhanh/ồn cùng ca luôn cùng tập. Không huấn luyện model; chỉ so ba cấu hình trên PhoWhisper-small INT8. Chia WAV theo ranh giới silence/8 giây của client, giữ mỗi sample đúng một lần. Chưa mô phỏng loa–micro, khử ồn trình duyệt, hội thoại nhiều người hoặc chất giọng thật.

## Kết quả chọn cấu hình trên tập phát triển

| Cấu hình | WER | CER | WAV có cờ thiếu mốc từ | Không lời sinh chữ | Thời gian suy luận |
|---|---:|---:|---:|---:|---:|
| current | 19.51% | 11.21% | 20/20 | 0/2 | 156.35s |
| beam10 | 19.67% | 12.11% | 20/20 | 0/2 | 195.46s |
| vocabulary | 31.13% | 24.37% | 20/20 | 0/2 | 162.02s |

Cấu hình được chọn trước khi mở holdout: **current**. Chỉ chọn phương án không tăng số control sinh chữ hoặc số WAV có cờ thiếu mốc trên development, rồi so WER/CER/thời gian. Mốc từ là cờ hỗ trợ đối soát, không xác định đầy đủ sai bên, sai quan hệ tổn thương hoặc mọi lỗi lâm sàng.

## Kết quả trên tập giữ riêng

| Cấu hình | WER | CER | WAV có cờ thiếu mốc từ | Không lời sinh chữ | Thời gian suy luận |
|---|---:|---:|---:|---:|---:|
| current | 21.25% | 13.13% | 65/65 | 0/2 | 386.55s |

### Điều kiện âm thanh · current

| Điều kiện | WER | CER | Số WAV |
|---|---:|---:|---:|
| clean | 21.03% | 12.96% | 45 |
| fan | 21.82% | 13.45% | 10 |
| fan_only | Không áp dụng | Không áp dụng | 1 |
| fast | 21.82% | 13.62% | 10 |
| silence | Không áp dụng | Không áp dụng | 1 |

## Toàn bộ 65 ca sạch · thống kê mô tả

Bảng này bao gồm cả tập phát triển nên không phải chỉ số đánh giá độc lập của cấu hình được chọn.

| Cấu hình | WER | CER | WAV có cờ thiếu mốc từ | Không lời sinh chữ | Thời gian suy luận |
|---|---:|---:|---:|---:|---:|
| current | 20.51% | 12.37% | 65/65 | Không áp dụng | 430.07s |

## Cờ rà soát theo loại mốc · tập giữ riêng

Đây là số nhóm từ kỳ vọng chưa khớp, không phải tỷ lệ lỗi chẩn đoán. Một nhóm có thể thuộc nhiều loại. Mốc có mặt cũng chưa xác nhận đúng quan hệ bên–tổn thương hoặc phủ định.

| Cấu hình | Loại mốc | Nhóm mốc thiếu / kỳ vọng | WAV có cờ |
|---|---|---:|---:|
| current | Bên trái/phải | 42/68 | 29 |
| current | Phủ định | 23/76 | 21 |
| current | BI-RADS | 47/48 | 47 |
| current | Số / đơn vị / thời gian | 88/156 | 53 |

## Giới hạn và quyết định

Không có cấu hình thử nghiệm nào vượt cấu hình hiện tại trên development; tiếp tục dùng cấu hình hiện tại.
Cổng áp dụng cấu hình mới (WER giảm, cờ mốc không tăng, control không tăng): **CHƯA ĐẠT**. Kết quả đạt chưa tự chứng minh mô hình đủ dùng độc lập; không đổi trọng số hoặc tự học từ bộ kiểm tra.
Có 7 nhóm mốc nguồn không khớp chính lời đọc gốc ở 65 ca sạch; giữ đầy đủ trong CSV để rà lại nhãn, không tính là lỗi model. WER/CER vẫn chấm toàn bộ lời đọc, không bỏ câu khó hoặc thiếu mốc.
WER = (thay thế + xóa + thêm) / số từ reference. Token tiếng Việt theo khoảng trắng, chuẩn Unicode/chữ thường/bỏ dấu câu. CER tính trên ký tự không khoảng trắng. Chưa quy đổi toàn bộ số bằng chữ, chữ viết tắt, đơn vị; sai số có phần khác biệt trình bày. Không chia control vào mẫu số WER; control tính riêng việc sinh văn bản.
Chỉ 10 ca holdout đầu theo mã có biến thể nhanh/tiếng quạt; điều kiện này chưa trải đều mọi nhóm bệnh. Không suy tỷ lệ nhóm ồn sang toàn bộ bệnh cảnh.
TTS có thể phát âm sai tên tiếng Anh/viết tắt; reference chưa được người nghe xác nhận. Không thể dùng số này làm sai số khi bác sĩ đọc thật. Cần bản ghi âm mới có nhãn bác sĩ đã soát, đặc biệt số đo, phủ định, trái/phải, BI-RADS; tách dữ liệu huấn luyện và kiểm tra theo người đọc/phiên thu.

## Tệp kiểm chứng

- [Chi tiết từng WAV và cấu hình](chi-tiet.csv)
- [Tóm tắt máy đọc được](summary.json)
- [Nghe và đối chiếu](nghe-doi-chieu.html)
- SHA256 file nguồn: `6eccbb6a02a67f5ec798a150aa23afef47e3705f2a0bddf8db84033ffef7075f`
- SHA256 giọng TTS: `ec7c89e2c85f4d1edc24b6120c18aaf1bda614f06b511567eb9c7c0de15e2dab`
- Giọng tổng hợp: Piper vi_VN-vais1000-medium; nguồn/giấy phép model: https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD ; Piper: https://github.com/OHF-Voice/piper1-gpl . Thông tin nguồn giọng cũng được lưu trong tài liệu bộ thử cũ; không tải thêm giọng hoặc gọi cloud.
- Audio, manifest, thiết lập chọn trước holdout và output chi tiết: `.speech-cache/ultrasound-evaluation-20261118/` trong v8. Không truy cập cơ sở dữ liệu vận hành, không sửa ca trình duyệt.
