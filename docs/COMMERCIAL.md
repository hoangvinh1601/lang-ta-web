# Chức năng cơ bản của một game thương mại – Làng Ta

Cách lập danh sách: so với những gì người chơi game "cozy" và người chơi Việt Nam hay khen hoặc chê
(nguồn ở cuối), cộng các yêu cầu tối thiểu của cửa hàng ứng dụng. Trạng thái tính đến 21/12/2026.

| # | Chức năng | Vì sao cần | Web | Godot |
|---|-----------|-----------|-----|-------|
| 1 | Màn hình tải và báo lỗi khi tải hỏng | Người chơi bỏ đi nếu màn hình trắng | Có (chữ đang tải, lỗi in ra) | Có (màn tải của Godot) |
| 2 | Lưu tiến trình tự động trên máy | Cozy = chơi từng đoạn ngắn rồi quay lại | Có (nhân vật, xu, túi đồ, nhạc) | Chưa (chỉ lưu cài đặt) |
| 3 | Cài đặt: âm lượng nhạc, âm thanh, chất lượng đồ họa | Máy yếu ở VN còn nhiều; tắt nhạc nơi công cộng | Có (mới) | Chưa |
| 4 | Tạm dừng / về menu bất cứ lúc nào | Không ép người chơi | Có (nút Trò chơi, Về) | Có (nút Về) |
| 5 | Hướng dẫn chơi lần đầu | Người mới cần biết đi, nói chuyện, làm việc | Có (gợi ý và hướng dẫn từng game) | Một phần (dòng gợi ý) |
| 6 | Điều khiển cả chuột/phím và cảm ứng | Phần lớn người chơi VN dùng điện thoại | Có (cần điều khiển ảo) | Có (cần điều khiển ảo) |
| 7 | Ghi công, giấy phép tài sản | Bắt buộc với tài sản CC0/Pixabay/Polygon | Có (Cài đặt và docs/ASSETS.md) | Có trong repo, chưa có trong game |
| 8 | Phiên bản và chính sách dữ liệu | Cửa hàng ứng dụng yêu cầu | Có (Cài đặt: dữ liệu chỉ ở máy này) | Chưa |
| 9 | Xoá dữ liệu / chơi lại từ đầu | Quyền của người chơi | Có (Cài đặt) | Chưa |
| 10 | Chạy được trên máy yếu | 54 triệu người chơi VN, đa số điện thoại tầm trung | Có (đồ họa Thấp) | Bản web dùng trình vẽ nhẹ |
| 11 | Không trả tiền để thắng | Play Together bị chê "pay together" | Đúng (chưa có cửa hàng tiền thật) | Đúng |
| 12 | Nhiều người chơi ổn định, chống gian lận | Lỗi mất kết nối và hack là lời chê lớn nhất | Máy chủ thử, chưa đưa lên mạng | Chung giao thức, chưa lên mạng |
| 13 | Thanh toán nội địa (MoMo, thẻ cào…) | VN chuộng ví và thẻ nội địa | Chưa, để sau khi có người chơi | Chưa |
| 14 | Phân tích lượt chơi (ẩn danh, có xin phép) | Biết người chơi bỏ ở đâu | Chưa | Chưa |
| 15 | Báo lỗi trong game | Sửa lỗi nhanh, người chơi thấy được lắng nghe | Chưa | Chưa |

## Nguồn
- Thị trường game di động VN 2025: khoảng 825 triệu USD, khoảng 54 triệu người chơi, chỉ 7–10% trả tiền – Pocket Gamer.biz.
- Đánh giá Play Together: khen vui và nhân vật dễ thương; chê văng game, mất kết nối, đồ đắt, hack; muốn thêm kiểu tóc, dáng người, sân nhà tự trang trí – báo cáo Kimola.
- Người chơi cozy: muốn thư giãn, tự chọn nhịp, có tiến bộ nhẹ, hoài niệm, phiên chơi ngắn, điều khiển mượt; sợ giao diện rối và áp lực – Sago.
