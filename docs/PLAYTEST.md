# Kiểm thử và góp ý người chơi – 21/12/2026 (cập nhật tối)

Kiểm trên Chrome máy tính, hai link công khai. Chưa kiểm trên điện thoại thật.

## 1. Tester – lỗi tìm thấy
| # | Bản | Lỗi | Mức | Trạng thái |
|---|-----|-----|-----|-----------|
| T1 | Web | Bảng Cài đặt đè lên bản đồ nhỏ, chữ "Nhạc nền" bị xuống dòng | Nhỏ | Đã sửa |
| T2 | Web | Bong bóng lời thoại của dân làng nằm dưới hàng nút trên cùng | Nhỏ | Đã sửa: bong bóng trượt xuống dưới hàng nút |
| T3 | Web | Camera lúc vào làng đứng sát lưng, nhân vật chiếm một phần ba màn hình | Vừa | Đã sửa: chỗ xuất phát lùi vào trong cổng, camera đủ xa |
| T4 | Web | Ô ăn quan bắt nhặt đủ 50 sỏi mới chơi được, người mới bị chặn | Vừa | Đã sửa: chơi bằng bộ mượn, đủ bộ riêng thưởng 10 xu |
| T5 | Godot | Màu bị bạc trắng trên trình duyệt | Lớn | Đã sửa, đã kiểm trên Chrome |
| T6 | Godot | Camera xuyên mái nhà gần chỗ xuất phát (mảng cam che nửa dưới) | Vừa | Đã sửa: mái cổng ẩn khi camera ở ngay trên |
| T7 | Godot | Thiếu so với web: mặt và nón, màu áo, việc làng, trò chơi trong làng, bản đồ nhỏ, nhạc, cài đặt, lưu | Lớn | Gần xong: đã có hết, trừ màn tạo nhân vật và bên trong nhà 3D |
| T8 | Cả hai | Chưa kiểm trên điện thoại thật và Safari | Vừa | Mở |
| T9 | Godot | Lần đầu mở link tải khoảng 25 giây (bộ chạy 35 MB, dữ liệu 9 MB) | Vừa | Mở: cần nén thêm hoặc bản ứng dụng |
| T10 | Godot | Đồ họa thô: khối màu phẳng, dân làng đứng chữ T, bụi cây là quả cầu | Lớn | Đã sửa: texture Poly Haven, trời HDRI, dân làng cử động, mặt và nón |
| T11 | Cả hai | Mặt nhân vật có vệt tối như đeo kính râm quanh mắt | Vừa | Đã sửa trên mô hình gốc, giữ râu ông cụ |
| T12 | Web | Bảng Việc làng không đóng bằng Esc, che lên màn tạo nhân vật | Nhỏ | Đã sửa: một bảng một lúc, Esc đóng |

## 2. Người chơi – góp ý (đối chiếu dữ liệu thị trường)
| # | Góp ý | Dựa vào | Ưu tiên |
|---|-------|---------|---------|
| P1 | Cho chơi Ô ăn quan, cờ gánh ngay một ván "chơi nhanh", nhặt sỏi để mở bàn đẹp hơn | Người chơi cozy bỏ đi khi bị ép, muốn tự chọn nhịp (Sago) | Xong cả hai bản |
| P2 | Thêm kiểu tóc, dáng người, màu da và cho trang trí sân nhà | Điều người chơi Play Together xin nhiều nhất (Kimola) | Một phần: web thêm 6 kiểu người, chiều cao, dáng, màu tóc; sân nhà chưa |
| P3 | Mục tiêu nhỏ mỗi ngày (giúp 3 người, câu 2 con cá) và thưởng xu | Phiên chơi ngắn, có tiến bộ nhẹ (Sago) | Xong cả hai bản |
| P4 | Ổn định trước khi mở online: không văng, có chống gian lận | Lời chê lớn nhất của Play Together (Kimola) | Cao khi lên online |
| P5 | Không bán sức mạnh; chỉ bán đồ trang trí với giá rẻ | Chỉ 7–10% người chơi VN trả tiền, ghét "pay to win" (Pocket Gamer, Kimola) | Cao |
| P6 | Giữ chất hoài niệm 1975–2000: tiếng loa xã, chợ phiên, Tết | Hoài niệm là lý do chơi cozy (Sago); khác biệt với game ngoại | Vừa |
| P7 | Chạy nhẹ trên điện thoại tầm trung, có đồ họa Thấp | 54 triệu người chơi VN, đa số di động (Pocket Gamer) | Xong cả hai bản; Godot còn tải lâu |
| P8 | Mời bạn bằng mã phòng, chơi nhóm 2–4 người | Lý do chơi Play Together là chơi cùng bạn (Kimola) | Vừa |
| P9 | Thanh toán bằng ví nội địa khi có bán đồ | Thói quen trả tiền ở VN (Pocket Gamer) | Thấp, để sau |

Nguồn: Pocket Gamer.biz (thị trường game di động Việt Nam 2025), Kimola (phân tích đánh giá Play Together), Sago (người chơi cozy).
