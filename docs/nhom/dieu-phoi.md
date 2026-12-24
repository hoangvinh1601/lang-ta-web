# Điều phối Đội 1: mục tiêu, việc đang chọn, quyết định

Mỗi nhóm để kết quả ở một file trong thư mục này (`thi-truong.md`, `trai-nghiem.md`, `an-ninh.md`...), viết đè, đầu file là kết luận dưới 10 dòng. File này do nhóm điều phối giữ. Bản Godot dùng chung thư mục này.

## Mục tiêu (lời chủ dự án, 23/12/2026)
Không yêu cầu quá cao về đồ họa, nhưng phải liền, đẹp; game nhẹ để máy nào cũng chơi được; trải nghiệm người chơi phải vui, thú vị.

## Tiêu chí (đề nghị, chủ dự án đổi được)
| Mục tiêu | Kiểm bằng | Bài kiểm | 24/12 |
|---|---|---|---|
| Liền | không vật nào bị cắt; đứng cạnh nhà không gì che quá 30% màn hình | `tests/visual/check.py`, `scan` | đạt, cả hai bản |
| Đẹp | chủ dự án đồng ý với ảnh của đúng bản đó | `release` chặn | chờ chủ dự án thử trên link thử |
| Nhẹ | mức máy yếu dưới 200 lệnh vẽ, 250 nghìn tam giác; 95% khung hình dưới 33 ms | `tests/perf/play.mjs`, `smooth.mjs` | đạt, cả hai bản |
| Máy nào cũng chơi | máy tính, điện thoại dọc và ngang; một điện thoại thật | `shoot.mjs` ba cỡ | thiếu máy thật |
| Vui | 6 người chơi lần đầu: vào ván trong 2 phút, quá nửa muốn chơi thêm | buổi chơi thử | chưa đo |

## Đang làm
Vòng tương tác 24/12 (I1 tới I7 trong `docs/FEEDBACK.md`): chủ dự án thử bản web rồi góp ý. Bản web làm trước, bản Godot đọc cùng các bảng. Xong thì chờ chủ dự án thử lại trên link thử.

## Hỏi chủ dự án
Mỗi vòng một câu, khi mọi nhóm đã Đạt: ảnh kết quả ở cả hai bản và phát hành luôn đúng bản đó. Các nhóm không tự hỏi chủ dự án; kết quả và câu hỏi của nhóm đưa về điều phối, điều phối tự quyết phần kỹ thuật. Chi tiết ở `docs/QUY_TRINH.md`.

## Quyết định
| Ngày | Chọn | Vì sao | Ai |
|---|---|---|---|
| 23/12 | Kiểu dáng mới phải có ảnh cho chủ dự án duyệt trước khi lên link chính | cây và camera bị chê nhiều lần sau khi đã lên link | chủ dự án nhắc lại, ghi thành quy trình |
| 23/12 | Mỗi vòng chỉ hỏi chủ dự án một lần, xem ảnh và phát hành chung một câu (thay cách hỏi từng bước) | chủ dự án thấy phải duyệt quá nhiều | chủ dự án góp ý, điều phối chọn cách |
| 23/12 | Mọi việc sửa đi theo 11 bước ở `docs/QUY_TRINH.md`: tìm lỗi gốc, sửa từ gốc, không vá chồng | vá nhiều lần làm game nặng thêm, lỗi cũ còn, lỗi mới sinh ra | chủ dự án |
| 24/12 | Kiểm ba lượt chỉ cho việc lớn hoặc mới, một lần ở cuối; việc nhỏ chỉ kiểm phần của nó | việc nào cũng chạy đủ thì tốn mà không bắt thêm lỗi | chủ dự án |
| 24/12 | Mã game web dài thêm khoảng 430 dòng cho vòng tương tác, mức nặng giữ nguyên: chỗ nặng nhất 133 lệnh vẽ, 281 nghìn tam giác (trần 230 và 360) | đây là tính năng mới, không phải sửa lỗi; phần thêm là bảng dữ liệu và ba file dùng chung cho mọi trò, mọi người làng | đội |
| 24/12 | Hết trận thì gỡ sạch chữ và bảng kết quả khỏi trang; lời nói xong thì gỡ ô | số phần tử trên trang lên xuống theo việc trận trước có kịp xong hay không, nên lượt kiểm lúc xanh lúc đỏ | dev, vòng tương tác |
