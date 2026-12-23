# Thử tải máy chủ: 1.000 người chơi đối kháng

Chạy lại: `npm run loadtest -- 1000 40` (số người, số giây; số thứ ba là phần trăm người rớt mạng, vào lại và gửi tin hỏng, ví dụ `-- 1000 40 10`). Kết quả máy ghi vào `docs/loadtest-<số người>.json`.
Máy chủ chạy ở tiến trình riêng; 1.000 người chơi ảo chia ra 3 luồng máy khách để máy khách không làm chậm phép đo.
Mỗi người ảo chơi như người thật: đi và đặt quân trong Caro, kéo đúng nhịp "Dô ta" và Ghì khi mệt trong Kéo co,
làm mini game khi được giao, nhảy dây, ném còn, rải quân Ô ăn quan, đi quân Cờ gánh.

## Phòng trong lần thử (21/12/2026)

| Trò | Kiểu | Số phòng |
|---|---|---|
| Caro sân đấu | Đội 4v4 | 33 |
| Kéo co | Đội 4v4 | 33 |
| Kéo co | 1v1 | 51 |
| Nhảy dây | Đội 3v3 | 27 |
| Ném còn | Đội 2v2 | 27 |
| Ô ăn quan | 1v1 | 51 |
| Cờ gánh | 1v1 | 27 |

## Checklist

| # | Hạng mục | Ngưỡng đạt | Kết quả 1.000 người | Đạt? |
|---|---|---|---|---|
| 1 | Nhịp máy chủ giữ đều | 20 nhịp/giây | 19,9 | Đạt |
| 2 | Thời gian xử lý mỗi nhịp | dưới 25 ms (nửa ngân sách 50 ms) | trung bình 17 ms, cao nhất 30 ms | Đạt |
| 3 | Phản hồi: bấm đến lúc thấy kết quả | p95 dưới 150 ms | p50 60 ms, p95 72 ms, p99 75 ms | Đạt |
| 4 | Phản hồi theo trò (p95) | dưới 150 ms | Kéo co 64, Ném còn 70, Ô ăn quan 73, Cờ gánh 74 ms | Đạt |
| 5 | Lỗi kết nối, rớt kết nối | 0 | 0 lỗi, 0 rớt | Đạt |
| 6 | Vào phòng | 1.000 người ngồi đủ chỗ dưới 10 giây | 4,3 giây | Đạt |
| 7 | Bộ nhớ máy chủ | dưới 512 MB | 123 MB | Đạt |
| 8 | Băng thông gửi xuống | dưới 50 KB/giây mỗi người | 11,8 KB/giây mỗi người (11,5 MB/giây tổng) | Đạt, sau khi sửa |
| 9 | Ván kết thúc có kết quả | trận xong phải có thắng thua hoặc hoà đúng luật | Kéo co 31/31, Ô ăn quan 50/51, Cờ gánh 22/26, Ném còn 18/27 có đội thắng (còn lại hoà đúng luật) | Đạt |
| 10 | Lệnh kéo bị mất | gần 0 | 17 lần trong 14.593 lần đo (máy khách bấm theo trạng thái cũ) | Đạt |
| 11 | Sức chứa một tiến trình | biết được trần | 2.000 người: nhịp 33 ms, CPU 89%, phản hồi p95 85 ms | Trần khoảng 2.500 người mỗi lõi CPU |

## Lỗi tìm thấy và đã sửa trong lần thử này

1. **Băng thông quá lớn (31 MB/giây cho 1.000 người).** Máy chủ gửi nguyên ảnh chụp trận 20 lần mỗi giây, kể cả tên người chơi và các trò theo lượt khi chẳng ai đi.
   Sửa: chỉ gửi phần đổi so với lần trước, số thực làm tròn 3 chữ số, trò theo lượt im lặng khi chưa ai đi, bản đầy đủ 2 giây một lần và ngay khi có người vào. Còn 11,5 MB/giây (giảm 63%). Bản web và Godot đều đã ghép được phần đổi.
2. **Mất lệnh khi bấm hai nút trong cùng một nhịp** (ví dụ vừa Kéo vừa thả Ghì). Máy chủ chỉ giữ lệnh cuối.
   Sửa: mỗi người có hàng chờ tối đa 4 lệnh, mỗi nhịp chạy một lệnh.
3. **Bảng mini game bỏ ngỏ** nếu người chơi rớt mạng giữa chừng. Sửa: sau 15 giây máy chủ tính là thua mini game và trả người chơi về kéo tiếp.

## Góp ý cho bước tiếp theo

- **Máy chủ thật:** một tiến trình Node chịu khoảng 2.500 người. Muốn hơn thì chạy mỗi lõi CPU một tiến trình và chia phòng theo mã phòng; phòng không nói chuyện với nhau nên chia rất dễ.
- **Chi phí mạng:** 11,8 KB/giây mỗi người, tức khoảng 42 MB mỗi giờ chơi. 1.000 người chơi cùng lúc trong 1 giờ là khoảng 42 GB băng thông ra. Khi chọn chỗ đặt máy chủ miễn phí, cần xem hạn mức băng thông trước.
- **Giảm thêm nếu cần:** gửi phần đổi sâu hơn một tầng (riêng hơi sức từng người trong Kéo co), hoặc bật nén WebSocket (tốn thêm CPU).
- **Gian lận:** mini game được chấm ở máy người chơi; máy chủ chỉ nhận kết quả khi nó đang giao mini game cho đúng người đó, và một lần thắng chỉ cho 6 giây tăng sức. Khi có xếp hạng thật nên chấm mini game trên máy chủ.
- **Thử thêm khi có máy chủ thật:** mạng điện thoại chậm (giả lập trễ 150–300 ms), người vào ra liên tục, chạy liền 1 giờ để xem rò bộ nhớ.
