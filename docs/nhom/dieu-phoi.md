# Điều phối Đội 1: mục tiêu, việc đang chọn, quyết định

Mỗi nhóm để kết quả ở một file trong thư mục này (`thi-truong.md`, `trai-nghiem.md`, `an-ninh.md`...), viết đè, đầu file là kết luận dưới 10 dòng. File này do nhóm điều phối giữ. Bản Godot dùng chung thư mục này.

## Mục tiêu (lời chủ dự án, 23/12/2026)
Không yêu cầu quá cao về đồ họa, nhưng phải liền, đẹp; game nhẹ để máy nào cũng chơi được; trải nghiệm người chơi phải vui, thú vị.

## Tiêu chí (đề nghị, chủ dự án đổi được)
| Mục tiêu | Kiểm bằng | Bài kiểm | 23/12 |
|---|---|---|---|
| Liền | không vật nào bị cắt; đứng cạnh nhà không gì che quá 30% màn hình | `tests/visual/check.py`, `scan` | chưa đạt |
| Đẹp | chủ dự án đồng ý với ảnh của đúng bản đó | `release` chặn | chưa đạt |
| Nhẹ | mức máy yếu dưới 200 lệnh vẽ, 250 nghìn tam giác; 95% khung hình dưới 33 ms | `tests/perf/play.mjs`, `smooth.mjs` | Godot sát mức, web gấp đôi |
| Máy nào cũng chơi | máy tính, điện thoại dọc và ngang; một điện thoại thật | `shoot.mjs` ba cỡ | thiếu máy thật |
| Vui | 6 người chơi lần đầu: vào ván trong 2 phút, quá nửa muốn chơi thêm | buổi chơi thử | chưa đo |

## Đang làm
1. Cây cối và camera: nhóm thiết kế. Camera tự tìm góc khác khi đứng gần mái (lời chủ dự án 23/12).
2. Nghiên cứu thị trường và độ vui.
3. An ninh sản phẩm và an ninh mạng.

## Hỏi chủ dự án
Mỗi vòng một câu, khi mọi nhóm đã Đạt: ảnh kết quả ở cả hai bản và phát hành luôn đúng bản đó. Các nhóm không tự hỏi chủ dự án; kết quả và câu hỏi của nhóm đưa về điều phối, điều phối tự quyết phần kỹ thuật. Chi tiết ở `docs/QUY_TRINH.md`.

## Quyết định
| Ngày | Chọn | Vì sao | Ai |
|---|---|---|---|
| 23/12 | Kiểu dáng mới phải có ảnh cho chủ dự án duyệt trước khi lên link chính | cây và camera bị chê nhiều lần sau khi đã lên link | chủ dự án nhắc lại, ghi thành quy trình |
| 23/12 | Mỗi vòng chỉ hỏi chủ dự án một lần, xem ảnh và phát hành chung một câu (thay cách hỏi từng bước) | chủ dự án thấy phải duyệt quá nhiều | chủ dự án góp ý, điều phối chọn cách |
| 23/12 | Mọi việc sửa đi theo 11 bước ở `docs/QUY_TRINH.md`: tìm lỗi gốc, sửa từ gốc, không vá chồng | vá nhiều lần làm game nặng thêm, lỗi cũ còn, lỗi mới sinh ra | chủ dự án |
