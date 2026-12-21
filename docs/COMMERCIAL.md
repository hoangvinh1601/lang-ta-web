# Chức năng cơ bản của một game thương mại – Làng Ta

Cách lập danh sách: so với những gì người chơi game "cozy" và người chơi Việt Nam hay khen hoặc chê
(nguồn ở cuối), cộng các yêu cầu tối thiểu của cửa hàng ứng dụng. Trạng thái cập nhật tối 21/12/2026.

| # | Chức năng | Vì sao cần | Web | Godot |
|---|-----------|-----------|-----|-------|
| 1 | Màn hình tải và báo lỗi khi tải hỏng | Người chơi bỏ đi nếu màn hình trắng | Có | Có; lần đầu 8,8 giây, lần sau 5 giây (lưu đệm) |
| 2 | Lưu tiến trình tự động trên máy | Cozy = chơi từng đoạn ngắn rồi quay lại | Có (nhân vật, xu, túi đồ, vườn, nhà, việc mỗi ngày) | Có (xu, túi đồ, vườn, nhà, việc mỗi ngày, cài đặt) |
| 3 | Cài đặt: âm lượng nhạc, âm thanh, chất lượng đồ họa | Máy yếu ở VN còn nhiều; tắt nhạc nơi công cộng | Có | Có |
| 4 | Tạm dừng / về menu bất cứ lúc nào | Không ép người chơi | Có | Có |
| 5 | Hướng dẫn chơi lần đầu | Người mới cần biết đi, nói chuyện, làm việc | Có | Một phần (cách chơi ghi trên từng trò, danh sách Việc làng) |
| 6 | Điều khiển cả chuột/phím và cảm ứng | Phần lớn người chơi VN dùng điện thoại | Có | Có |
| 7 | Ghi công, giấy phép tài sản | Bắt buộc với tài sản CC0/Pixabay/Polygon/Poly Haven | Có | Có |
| 8 | Phiên bản và chính sách dữ liệu | Cửa hàng ứng dụng yêu cầu | Có | Có |
| 9 | Xoá dữ liệu / chơi lại từ đầu | Quyền của người chơi | Có | Có |
| 10 | Chạy được trên máy yếu | 54 triệu người chơi VN, đa số điện thoại tầm trung | Có (đồ họa Thấp) | Có (đồ họa Thấp: vẽ 70%, tắt bóng) |
| 11 | Không trả tiền để thắng | Play Together bị chê "pay together" | Đúng | Đúng |
| 12 | Nhiều người chơi ổn định, chống gian lận | Lỗi mất kết nối và hack là lời chê lớn nhất | Máy chủ thử chịu 1.000 người (docs/LOADTEST.md), chưa đưa lên mạng: cần bạn chọn chỗ đặt máy chủ | Chung giao thức, chưa lên mạng |
| 13 | Thanh toán nội địa (MoMo, thẻ cào…) | VN chuộng ví và thẻ nội địa | Chưa, để sau khi có người chơi | Chưa |
| 14 | Phân tích lượt chơi (ẩn danh, có xin phép) | Biết người chơi bỏ ở đâu | Chưa: cần bạn chọn dịch vụ và câu xin phép | Chưa |
| 15 | Báo lỗi trong game | Sửa lỗi nhanh, người chơi thấy được lắng nghe | Có (Cài đặt: chép thông tin lỗi hoặc gửi lên GitHub) | Có |

Godot đã có màn tạo nhân vật, phòng 3D trong nhà và góc nhìn thứ nhất (21/12). Còn thiếu ở Godot so với web: chơi online cho Ô ăn quan và cờ gánh.

## Nguồn
- Thị trường game di động VN 2025: khoảng 825 triệu USD, khoảng 54 triệu người chơi, chỉ 7–10% trả tiền – Pocket Gamer.biz.
- Đánh giá Play Together: khen vui và nhân vật dễ thương; chê văng game, mất kết nối, đồ đắt, hack; muốn thêm kiểu tóc, dáng người, sân nhà tự trang trí – báo cáo Kimola.
- Poly Haven (polyhaven.com): bề mặt và bầu trời CC0 dùng cho bản Godot.
- Người chơi cozy: muốn thư giãn, tự chọn nhịp, có tiến bộ nhẹ, hoài niệm, phiên chơi ngắn, điều khiển mượt; sợ giao diện rối và áp lực – Sago.
