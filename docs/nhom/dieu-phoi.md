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
| 26/12 | Cả làng: mỗi nơi một nền và một viền sáng riêng; bớt nặng ở đống sỏi (4.292 còn 880 tam giác một đống) thay vì hạ độ nét. Ý trái chiều: thêm cờ, diều, chong chóng là thêm lệnh vẽ (110 lên 115 ở cổng); nhận vì tam giác giảm 8% và vẫn dưới trần | chủ dự án duyệt góc mẫu; mờ là do vẽ nhỏ rồi phóng to nên không được bớt điểm ảnh trước | chủ dự án, dev |
| 26/12 | Ba luật chung cho mọi trò: bấm-bấm, kéo và phím đều đi được; bấm hụt thì nói vì sao ngay chỗ bấm; luôn có một dòng nói tới lượt ai và làm gì. Ý trái chiều: nhiều chữ làm rối màn; nên mỗi lúc chỉ một dòng | chủ dự án không đặt được cờ gánh, không theo kịp ô ăn quan 3D | người phản biện, dev |
| 26/12 | Kéo co: ván đầu chỉ có nhịp, trận chờ trúng hai nhịp mới chạy, mini game từ ván hai, đồng hồ mini game chờ cú bấm đầu; mỗi nhịp một cú bấm nên bấm loạn không thắng. Ý trái chiều: ván đầu người mới luôn thắng thì quá dễ; nhận vì ván đầu là ván học, từ ván hai mức Dễ người mới thắng khoảng nửa số ván | chủ dự án thấy khó chơi và khó hiểu | người phản biện, dev |
| 26/12 | Nhảy dây: vòng dây đầu chỉ để nhìn; nút chỉ sáng khi bấm lúc đó chắc chắn qua dây (trước đây nút sáng sớm hơn cú nhảy nên bấm đúng lúc sáng vẫn vấp) | tay vụng bấm ngay khi nút sáng thì bị loại ở vòng đầu | dev |
| 26/12 | Thêm lượt chơi thử bằng tay vụng (`tests/visual/clumsy.mjs`), chạy tay trước khi đưa bản thử, chưa đưa vào CI. Ý trái chiều: không ở CI thì dễ quên; để lại vòng sau vì mỗi trò mất khoảng một phút | bài kiểm luật xanh mà người chơi vẫn không đi được | dev |
| 26/12 | Camera coi người đang đứng, cờ trên cầu, dây cờ, cột sân khấu và cột sạp là vật có thật; đang đi thì không né người. Loại bề mặt chỉ trò mới có thì dựng shader lúc mở làng. Ý trái chiều: né cả người đang đi thì hình lắc theo từng người qua lại; mở làng thêm bốn món nhỏ không ai thấy. Mã dài thêm khoảng 25 dòng, chủ yếu là dữ liệu vật và bài kiểm | camera chỉ biết nhà và cây nên lưng dân làng che mất bạn ở 18 trên 93 chỗ đứng cạnh họ; mở Ô ăn quan phải dừng để dựng 4 shader | dev |
| 27/12 | Mỗi nhà có một nghề hoặc một nếp riêng, ghi bằng dữ liệu (`PROPS[].has` trong village.js: món, chỗ, hướng), dựng từ mẫu đã có; món đứng dưới đất thì chặn đường đi theo `FOOT`. Ý trái chiều: mười ba bộ đồ là mười ba thứ phải giữ; nhận vì chỉ là một bảng, thêm nhà thứ mười bốn là thêm một dòng, và bài đi thử mọi vật bắt được chỗ kẹt giữa đồ đạc | mười ba nhà bày y như nhau | thiết kế, dev |
| 27/12 | Mức nhẹ không có bóng thật thì mọi vật đứng trên đất có một vệt bóng dưới chân, gộp thành một lần vẽ. Ý trái chiều: bật bóng thật ở mức nhẹ thì đẹp hơn; bỏ vì đó là phần nặng nhất của khung hình | đống rơm, cây, nhà trông như lơ lửng ở mức nhẹ | dev |
| 27/12 | Mọi phép "đã bao lâu rồi" của việc làng đi qua một hàm (`since`): đồng hồ máy lùi lại thì coi như đã chờ đủ. Ý trái chiều: chỉnh đồng hồ để khỏi chờ thì dễ; chấp nhận vì chơi một mình, còn hơn người đổi múi giờ phải chờ cả ngày | máy chỉnh lùi giờ thì đống sỏi, luống rau, nhà đang dựng bắt chờ rất lâu | dev |
| 27/12 | Lượt chơi bằng tay vụng vào CI, hai màn: điện thoại dọc và 1920x1080; bản thử chờ nó xanh. Bài bấm nút tách thành việc riêng, hai phần, vì đã sát giới hạn 5 phút. Bỏ được câu "chưa đưa vào CI" ở dòng 26/12. Mã dài thêm khoảng 80 dòng cả đợt, hơn nửa là dữ liệu đồ đạc và mẫu của chúng | dễ quên khi chạy tay; lượt này bắt thêm lời nhắc che chữ ở sân Caro màn dọc và bảng cách chơi bị hở | dev |
| 27/12 | Lời nhắc ở bàn 3D nằm ngoài mặt bàn: dưới bàn, hết chỗ thì trên bàn, hết nữa thì góc phải dưới hàng chữ; bàn dời thì lời dời theo (`putTold` trong play.js, cùng luật với bản Godot). Ý trái chiều: lời nằm cạnh chỗ bấm thì thấy ngay hơn; bỏ vì nó che đúng quân đang nhìn, và nét đỏ trên bàn đã chỉ chỗ vừa ăn quân | bản Godot lộ lỗi trước, soi lại thấy web cũng bị ở cả bốn cỡ màn | dev |
| 28/12 | Cờ gánh: quân đang cầm nằm ngay dưới con trỏ, một hàm (`lit` trong board3d.js) vừa vẽ chấm sáng vừa quyết định thả vào đâu; không chấm nào sáng thì quân ở lại trên tay. Ý trái chiều: thả đâu cũng hút vào chấm gần nhất thì khỏi bị từ chối; bỏ vì buông tay để đổi ý lại thành đi nhầm, mà không rút lại được | quân vẽ lệch con trỏ gần nửa hàng, ba hàng xa bị từ chối | dev |
| 28/12 | Bài kiểm trò chơi phải bấm theo HÌNH đã vẽ (`see` trong clumsy.mjs), không theo toạ độ tính từ mã; bốn cỡ màn, chuột và chạm, vào CI | bài cũ tính chỗ bấm bằng đúng công thức của mã nên xanh trong khi người chơi không đặt được | dev |
| 28/12 | Kéo co: ván nào cũng có mini game, ván đầu là bài dễ nhất, báo trước 3 giây; chưa có mini game thì chưa ai thắng. Ý trái chiều: ván đầu nhiều thứ quá thì rối; nhận vì giấu im lặng còn tệ hơn, và mini game chờ bấm mới chạy giờ | người chơi một ván tưởng không có mini game | dev |
| 28/12 | Lời trong mọi trò là MỘT dòng ở hàng trên, tối màu trong chốc lát khi có chuyện vừa xảy ra. Thay cho quyết định 27/12 về lời nằm quanh bàn (`putTold` đã bỏ) | lời nổi xa mắt, đè dòng khác, nhỏ ở màn lớn | dev |
| 28/12 | Thuyền neo, thuyền chèo là vật cứng với người bơi, tính cả phần đầu; thuyền chèo dừng chờ người; vịt thì dạt ra, không chặn ai (`afloat`, `row`, `shy` trong drift.js). Ý trái chiều: vịt cũng cứng thì một luật cho mọi thứ; bỏ vì cả đàn thành bức tường ngay lối xuống sông | bơi xuyên qua thuyền; vịt chặn đường | dev |
| 28/12 | Bảng kết quả không nhận bấm trong 0,9 giây đầu, thẻ mini game trong 0,6 giây đầu; màn dọc thì bảng nằm trên chỗ nút lớn: cú bấm theo đà không phải câu trả lời | bấm nhịp cuối mở luôn ván mới | dev |
