# Kiểm thử và góp ý người chơi – cập nhật 22/12/2026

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
| T7 | Godot | Thiếu so với web: mặt và nón, màu áo, việc làng, trò chơi trong làng, bản đồ nhỏ, nhạc, cài đặt, lưu | Lớn | Xong: thêm tạo nhân vật, phòng 3D, góc nhìn thứ nhất; còn online cho Ô ăn quan, cờ gánh |
| T8 | Cả hai | Chưa kiểm trên điện thoại thật và Safari | Vừa | Mở |
| T9 | Godot | Lần đầu mở link tải khoảng 25 giây (bộ chạy 35 MB, dữ liệu 9 MB) | Vừa | Đã sửa: dữ liệu 4,9 MB, lần đầu 8,8 giây, lần sau 5 giây |
| T10 | Godot | Đồ họa thô: khối màu phẳng, dân làng đứng chữ T, bụi cây là quả cầu | Lớn | Đã sửa: texture Poly Haven, trời HDRI, dân làng cử động, mặt và nón |
| T11 | Cả hai | Mặt nhân vật có vệt tối như đeo kính râm quanh mắt | Vừa | Đã sửa trên mô hình gốc, giữ râu ông cụ |
| T12 | Web | Bảng Việc làng không đóng bằng Esc, che lên màn tạo nhân vật | Nhỏ | Đã sửa: một bảng một lúc, Esc đóng |

## 1b. Vòng 12 (21/12 tối): góp ý của bạn, kiểm lại từng dòng
| # | Góp ý | Cách kiểm | Kết quả |
|---|-------|-----------|---------|
| R1 | Godot đi lại giật lag | Đếm lệnh vẽ: 1403 xuống 586; tự hạ chất lượng khi dưới 40 khung/giây; chơi trên Chrome | Đạt |
| R2 | Màu sắc, không khí chưa giống làng quê | Ảnh chụp: nắng vàng chiều, trời ấm, sương nhẹ, cỏ và lúa đung đưa, khói bếp, chất liệu kiểu vẽ tay | Đạt (nhìn trên Chrome) |
| R3 | Mở Godot phải vào thẳng làng, không hiện bảng | Mở link: vào làng ngay, nút Trò chơi ở góc | Đạt |
| R4 | Kéo co giả, thiếu độ khó, căng lực, thế kéo | Test tự động: kéo đúng nhịp thắng máy Dễ, bấm loạn thua máy Vừa, đứng yên thua; chơi thật trên cả hai bản | Đạt |
| R5 | Mini game tăng sức kéo, xuất hiện ngẫu nhiên, mỗi người trong đội một kiểu | Test tự động: 3 kiểu đều xuất hiện, thời điểm ngẫu nhiên, đồng đội không trùng kiểu; cả 3 mini game đều thắng được | Đạt |
| R6 | Godot thiếu tạo nhân vật, nội thất, góc nhìn thứ nhất, tải 25 giây | Chơi thật trên Chrome: đổi nhân vật rồi về làng mặc đồ mới; phòng 3D có đồ; phím V | Đạt |
| R7 | Máy chủ 1.000 người đối kháng | docs/LOADTEST.md: đạt 11/11 mục, sửa 3 lỗi | Đạt |
| R8 | Kiểm trên điện thoại | Không thu nhỏ được cửa sổ Chrome để giả điện thoại; chưa có máy thật | Chưa kiểm |

## 1c. Vòng 13 (22/12 rạng sáng): góp ý của bạn, kiểm lại từng dòng
| # | Góp ý | Nguyên nhân / cách sửa | Cách kiểm | Kết quả |
|---|-------|------------------------|-----------|---------|
| V1 | Godot vào là đứng máy | Cả làng gộp thành vài khối to phủ cả đảo nên không bao giờ bị bỏ qua khi khuất, bóng vẽ lại tất cả (1,86 triệu tam giác). Sửa: gộp theo ô 46 m, cây cỏ theo ô 32 m, ẩn ngoài 110 m, bóng chỉ 32 m quanh người chơi, mỗi màu một vật liệu. Còn khoảng 260 nghìn tam giác, 734 vật cần vẽ (trước 1.337: trên Intel UHD trình duyệt bỏ trống cả làng) | Chrome của bạn, Intel UHD: làng hiện đủ, 25–50 khung hình/giây | Đạt |
| V2 | Tay bàn cờ 3D bản web lơ lửng | Tay bạn nối tay áo từ dưới màn hình; tay đối thủ nối từ vai xương của nhân vật ngồi đối diện, tay thật của nhân vật đó thu lại để không thành hai tay | Chơi Ô ăn quan 3D trên Chrome, nhìn lúc bốc và rải | Đạt |
| V3 | Kéo co: khi chơi mini game hai đội phải đứng giữ dây | Mọi người cùng dừng, dây đứng yên, không ai kéo được tới khi xong; lúc dừng nay theo hạt giống của trận | Test tự động: dây không nhúc nhích lúc dừng; đồng đội khác kiểu mini game | Đạt |
| V4 | Nhảy dây chưa mượt và nhanh quá | Dây quay chậm hơn, tăng dần, đường quay mượt | Chơi thật cả hai bản | Đạt |
| V5 | Ném còn khó, thiếu hướng dẫn, lượt không rõ | Thẻ cách chơi trước trận, vòng còn to hơn, bảng "Lượt của …" | Chơi thật cả hai bản | Đạt |
| V6 | Cập nhật ASSETS.md theo cách dùng | Ghi mô hình nào dùng ở đâu, rig, bộ nhà làng | Đọc lại file | Đạt |
| V7 | Nhân vật xấu hơn bản gốc | Rig hai chibi Tripo bằng Blender (miễn phí, chạy không giao diện): 11 xương, 11 động tác (đứng, đi, chạy, kéo, ngồi, vẫy, leo…), áo đổi màu, nón lá | Ảnh chụp nhiều góc, chơi trên hai bản | Đạt |
| V8 | Map giả, khối hộp | docs/LEVEL_DESIGN.md; 18 mô hình làng mới (nhà ngói, nhà tranh, đình, cổng làng, giếng, sạp chợ, gác chuông, xích đu, miếu…) dán vân Poly Haven; ánh sáng nắng chiều | Ảnh chụp: cổng, chợ, trong nhà, đình, ao, vườn | Đạt |
| V9 | Vào nhà, tương tác môi trường | Vào nhà qua cửa (không xuyên tường, mái ẩn khi ở trong), ngồi chõng và giường, đánh đu, đánh chuông, mở cổng vườn, lội ao, leo cây hái quả | Test tự động hai bản; chơi thật web; Godot chạy thử trên máy | Đạt |
| V10 | Dùng skill test, kiểm toàn bộ | Web 70/70, Godot 26 test + 2 bài chạy thử làng và trò chơi, 1.000 người chơi: 0 lỗi, 0 rớt, độ trễ p95 72 ms | Chạy lại sau mỗi lần sửa | Đạt |
| V11 | Điện thoại thật | Không có máy thật | | Chưa kiểm |

## 1d. Vòng 14 (22/12 sáng): góp ý của bạn, kiểm lại từng dòng
Máy kiểm: Chrome trên máy bạn (Intel Iris Xe, màn 1536×730, phóng 125%).

| # | Góp ý | Nguyên nhân / cách sửa | Cách kiểm | Kết quả |
|---|-------|------------------------|-----------|---------|
| W1 | Dân làng cử động giả (kéo co, leo cây, câu cá) | Bộ xương cũ chỉ 11 xương, động tác tự đặt tay. Nay 22 xương và 24 động tác quay thật từ Quaternius Universal Animation Library 1 và 2 (CC0, không tốn credit Meshy/Tripo): đi, chạy, ngồi, nói chuyện, câu cá, cấy, gặt, tưới, gánh, cuốc, ném, khoanh tay… Kéo co và leo cây làm lại | Ảnh từng động tác hai góc; chơi thật bản web | Đạt |
| W2 | Bản web lag | 1.484 lệnh vẽ mỗi khung. Gộp vật đứng yên theo ô 40 m (màu phẳng dùng chung một vật liệu), trâu 106 phần còn 3, lũy tre và cỏ rút gọn, không vẽ quá tầm sương, tự hạ chất lượng khi chậm | Chrome máy bạn: 26 → 52–55 khung/giây ở chất lượng cao | Đạt |
| W3 | Godot lag | Đo: chậm ở phần xử lý mỗi khung của Godot trên trình duyệt (cảnh trống cũng chỉ 48 khung/giây). Bỏ đếm nút nặng mỗi giây, dân làng xa đứng yên, gộp thêm vật | Chrome máy bạn: 35–36 khung/giây, khung chậm nhất 39 ms, không giật cục | Đạt một phần: chưa tới 60 |
| W4 | Godot mờ | Tự giảm nửa độ phân giải khi chậm, rồi phóng to lại. Đã bỏ; thêm khử răng cưa 2x; vẽ thẳng lên màn hình (khung phụ làm xỉn màu) | Ảnh trên Chrome máy bạn | Đạt |
| W5 | Đồ họa phải rõ, sạch, láng như ảnh low-poly mẫu, không cần kiểu AAA | Godot: bỏ vân ảnh lấm tấm, màu phẳng mờ (matte), trời vẽ, ánh sáng dịu ít tương phản, ít cỏ hơn nhiều hoa hơn | Ảnh nhiều góc: cổng, chợ, nhà, đình | Đạt |
| W6 | Godot và web giống nhau | Godot nay theo kiểu low-poly màu phẳng có bóng mềm, web giữ kiểu hoạt hình viền đậm; thêm bản Godot cho Windows chạy bằng card đồ họa | Ảnh so sánh; bản Windows build xong (43 MB) | Đạt; bản Windows chưa chạy thử trên máy thật |
| W7 | Camera lỗi: mái bị cắt, mảng tường chĩa lên | Đầu hồi là một phần tường nên khi giấu mái nó đứng trơ lại; mái giấu cả khi chỉ chắn đường nhìn. Nay đầu hồi đi cùng mái, chỉ giấu nguyên mái khi camera ở trong mái hoặc nhân vật đứng dưới hiên (camera nhìn gần từ trên xuống), cần camera co vào như lò xo, mặt phẳng gần 0,15 m | Vòng kiểm camera: 4 mặt tường, dưới hiên, trong nhà, đình (Godot); dưới hiên, chợ, bờ sông (web) | Đạt |
| W8 | Kiểm toàn bộ | Web 70/70, Godot 26/26 + chạy thử làng và trò chơi, 1.000 người chơi: 0 lỗi, 0 rớt, độ trễ p95 75 ms | Chạy lại sau sửa | Đạt |
| W9 | Điện thoại thật | Không có máy | | Chưa kiểm |

## 1e. Vòng 15 (22/12 trưa): góp ý của bạn, kiểm lại từng dòng
Máy kiểm: Chrome trên máy bạn (Intel Iris Xe, 1536×730, phóng 125%), ảnh dựng Godot trên máy chủ (OpenGL và Vulkan Forward+).

| # | Góp ý | Nguyên nhân / cách sửa | Cách kiểm | Kết quả |
|---|---|---|---|---|
| X1 | Cử động như khối | Da gắn xương cứng theo khối: dựng lại bằng trọng số mềm (heat), hàn mép, vùng đầu chỉ theo đầu/cổ. Chân bước rộng hơn 1,3–1,4 lần | Ảnh tư thế 8 động tác, 2 chibi | Pass |
| X2 | Con chó nhảy lò cò | Thay chó vẽ tay bằng chó Shiba Quaternius (CC0), có đi, phi, đứng | Ảnh Godot giữa lúc Tũn chạy: chó phi theo | Pass (web + Godot) |
| X3 | Di chuyển nhòe, lag | (1) Tốc độ 6 m/giây nhưng chân chạy clip đi bộ: chân trượt. Nay chạy 4,2 m/giây, clip chạy tăng tốc theo tốc độ (đo bằng tests/_stride.gd), Shift chạy nhanh 5,8. (2) Web: bóng chỉ vẽ cách khung, nay vẽ mỗi khung khi chạy. (3) Web: nền cỏ có sợi 1 điểm ảnh rung khi đi, đã bỏ. (4) Godot: camera đuổi theo trễ, nay đi liền với nhân vật | Chơi bằng phím trong Chrome, ảnh giữa lúc chạy | Pass |
| X4 | Godot lag, đi không đúng ý | Đi theo hướng camera, tăng tốc và dừng êm. Đo trong Chrome: W 3,3 giây đi 13,5 m đúng hướng. Khung hình 32–35 (cảnh gần như trống vẫn chỉ 43): giới hạn của Godot chạy trên trình duyệt, MSAA không ảnh hưởng | Đo trong Chrome | Pass điều khiển; khung hình giới hạn ở trình duyệt |
| X5 | Godot chưa khác web | Thêm: nước gợn sóng lấp lánh, mây trôi, chim én, bướm. Bản Windows chuyển Forward+: bóng mềm tiếp xúc, ánh sáng dội, ánh rực nhẹ, cảnh xa nhòe | Ảnh so sánh OpenGL và Forward+ | Pass (bản Windows chưa chạy trên máy Windows thật) |
| X6 | Web: lỗ đen trên trời ở màn mở đầu (tìm thấy khi kiểm) | Vòm trời đặt quanh làng bị mặt phẳng xa cắt; nay đặt quanh camera | Chrome | Pass |
| X7 | NPC Godot thiếu động tác (tìm thấy khi kiểm) | Dữ liệu xuất sang Godot thiếu các cờ câu cá, thả diều, xe đạp, chó: nay xuất đủ | village_smoke | Pass |

Hồi quy: web 70/70, Godot 26/0, village_smoke, folk_smoke, 996 người chơi 0 lỗi (p95 75 ms), camera 5 chỗ (tường, mái hiên, trong nhà, đình, cây đa).

## 1f. Vòng 16 (22/12 chiều): làm đẹp theo ảnh tham khảo (phong cách mô hình đồ chơi)
Tham khảo phong cách (không chép): khối bo tròn như đất nặn, cửa sổ sáng ấm, viền sáng, bóng mềm, nhiều chi tiết nhỏ.

| # | Việc | Cách làm | Cách kiểm | Kết quả |
|---|---|---|---|---|
| Y1 | Khối bo tròn | Bộ nhà làng (nhà, đình, trường, sạp, cổng, giếng...) bo 1 nấc ở cạnh khối to, pháp tuyến theo diện tích; thanh mảnh giữ nguyên. Tổng mặt 6.532 lên 11.488 | Ảnh trưng bày nhà tranh và đình | Pass |
| Y2 | Sáng ấm | Ô cửa sổ phát sáng vàng, đèn lồng đỏ ở hiên nhà và đình; nắng ấm, nền trời mát | Ảnh OpenGL và Forward+ | Pass |
| Y3 | Chất liệu đất nặn | Bóng mềm, viền sáng ấm quanh nhà và người | Ảnh | Pass |
| Y4 | Chi tiết nhỏ | Chậu hoa ở hiên, chậu quất hai bên bậc đình | Ảnh | Pass |
| Y5 | Giao diện | Chữ Nunito (OFL, đủ dấu tiếng Việt), nút bo tròn, bóng mềm, nổi khi rê chuột, lún khi bấm; chữ trên đầu dân làng cùng kiểu | Chrome | Pass |
| Y6 | Bản web | Cùng bộ nhà mới, cửa sổ và đèn lồng sáng | Chrome: 50 khung hình | Pass |

Hồi quy: web 70/70, Godot 26/0, village_smoke, folk_smoke, camera 5 chỗ. Chrome: Godot 32 khung hình (như vòng 15), web 50.

## 1g. Vòng 17 (22/12 chiều): mở game làm cả máy giật, màn hình chớp đen
Nguyên nhân: lúc mở, card đồ họa laptop phải dựng và biên dịch mọi thứ trong một khung hình; khung quá dài thì Windows khởi động lại đồ họa (chớp đen).

| # | Việc | Cách làm | Đo trên Chrome của bạn | Kết quả |
|---|---|---|---|---|
| Z1 | Godot: làng hiện dần | Mỗi khung chỉ hiện vài phần, gần trước xa sau, trong khoảng 50 khung | Lần mở sau: khung dài nhất 0,9 giây | Pass |
| Z2 | Godot trình duyệt: nhẹ hơn | Bỏ khử răng cưa MSAA, bóng 1024 lọc nhẹ, ánh trời nhỏ; PC vẫn đầy đủ | 32 khung hình, như trước | Pass |
| Z3 | Màn chờ | Màu trời thay vì đen | Chrome | Pass |
| Z4 | Không đánh thức card rời, đồ họa bị ngắt thì báo và tải lại | Cả hai bản | Kiểm cấu hình | Pass (chưa gặp ngắt thật) |
| Z5 | Web: mở nhẹ rồi mới tăng | Mật độ điểm ảnh 1, bóng 1024; lên đầy đủ sau 6 giây mượt | Chrome | Pass |
| Z6 | Web: gộp mô hình không đứng hình | Chia việc gộp thành từng lát 8 ms | Khung dài nhất 1,8 giây xuống 0,19 giây | Pass |
| Z7 | Web: bảng tạo nhân vật đè lên làng | Làng sau bảng chỉ vẽ lại 8 lần mỗi giây, không tính vào giảm chất lượng | Không còn tụt xuống tắt bóng | Pass |

Còn lại: lần mở Godot đầu tiên vẫn có vài khung khoảng 1 giây (card đồ họa biên dịch từng loại bề mặt). Lần mở sau nhanh vì đã lưu.

## 1h. Vòng 18 (22/12 tối): nhân vật vỡ, camera cạnh nhà
| # | Việc | Nguyên nhân | Cách làm | Kiểm tra | Kết quả |
|---|---|---|---|---|---|
| A1 | Khe trắng trên người | Lưới bị giảm mặt trước khi hàn đường nối: 1.117 đến 2.144 cạnh hở mỗi người | Nặn lại nhân vật thành từng mảnh kín (`tools/chibi_build.py` trong lang-ta-godot), không dùng ảnh dán | `tests/people.test.js`: không mảnh nào có cạnh hở; mọi kiểu trong bảng tạo nhân vật và 21 dân làng đủ mảnh | Pass |
| A2 | Mảng xám trên áo | Đổi màu áo bằng cách dò màu trên ảnh | Mỗi mảnh một ô màu, đổi trực tiếp | Ảnh 8 góc | Pass |
| A3 | Quần, da lòi qua áo khi chạy, cúi | Vạt áo quá ít điểm nên cắt ngang chỗ gập | Thêm điểm ở hông, bỏ phần da và quần nằm khuất trong áo | Ảnh 5 bộ đồ × 15 động tác | Pass (áo dài lúc cúi gặt còn vài chấm nhỏ) |
| A4 | Camera nhìn từ trên xuống, nhà bị cắt khi đứng cạnh tường | Mã cũ cố ý giở mái và đưa camera lên đầu | `src/game/camera.js`: giữ góc nhìn, tự tìm độ nghiêng thoáng; nhà chắn thì cả căn mờ như kính; trong nhà mái và tường phía camera mờ | `tests/camera.test.js`: khoảng 2.500 góc quanh 32 công trình và 1.500 chỗ ngẫu nhiên, luôn thấy người | Pass |
| A5 | Cây to, lũy tre che người | Không có | Lá và thân mở một vòng quanh người chơi | Ảnh gốc đa, lũy tre, dừa | Pass |
| A6 | Web: trường làng to gấp đôi, đi xuyên tường | Giữ tỉ lệ của hình tạm | Trả về 1:1 | Ảnh | Pass |
| A7 | Bóng răng cưa | Bộ lọc bóng Godot bản web ở mức thấp nhất | Tăng một mức, máy mượt thì dùng bản đồ bóng 2.048 | Ảnh phóng to | Pass |
| A8 | Godot: kéo co hai đội quay lưng vào nhau | Sai góc quay | Quay mặt vào nhau, dây ngang tay | Ảnh | Pass |

## 1i. Vòng 19 (23/12): cây dừa bị cắt ngang, lá che màn hình
| # | Việc | Nguyên nhân | Cách làm | Kiểm tra | Kết quả |
|---|---|---|---|---|---|
| B1 | Thân cây bị đứt khúc, tán lá vẫn đặc (cả hai bản) | Vòng 18 khoét lỗ tròn trên cây theo vị trí trên màn hình | Mỗi cây, khóm tre, tảng đá, đống rơm, biển gỗ mờ nguyên cả vật; bỏ hẳn kiểu khoét lỗ | `camera.test.js`, `run_tests.gd` (dựng lại đúng chỗ đứng trong ảnh) | Pass |
| B2 | Còn gì khác che người chơi không | Chỉ thử với hình khối đơn giản | `tests/in_the_way.gd`: chiếu tia vào mô hình thật ở 4.000 góc, chạy trong CI | 0 góc bị che | Pass |
| B3 | Camera bị kéo sát khi đứng cạnh đá, rơm | Coi là vật cứng | Mờ đi như cây; camera giữ một khoảng cách | Kiểm thử | Pass |
| B4 | Vệt trắng trên cỏ | Con bướm chỉ có hai cánh trắng phẳng | Vẽ lại cánh, thân; bỏ màu trắng | Ảnh | Pass |
| B5 | Bóng trên tường còn bậc | Bản đồ bóng 1.024 cho máy dưới 45 fps | Dồn bóng trong 26 m thay vì 32 m; không bật 2.048 ở máy yếu vì sẽ giật thêm | Ảnh phóng to | Một phần: máy dưới 45 fps còn bậc nhỏ |
| B6 | Chữ "Vườn rau" nhỏ, lặp 4 lần; dòng hướng dẫn sát mép | Mỗi luống một nhãn, chữ cao 13 cm | Mỗi cụm một nhãn, chữ to hơn, nhà che được nhãn; dòng hướng dẫn có nền, tự ẩn sau 12 giây | Ảnh máy tính và cỡ điện thoại | Pass |
| B7 | Tre bản Godot quá mập, che kín | Phóng to đều cả bề ngang | Thân thon như bản web | Ảnh | Pass |

## 1j. Vòng 20 (23/12): màn hình chớp đen, giật lag. Bản vá an toàn
Không mở game trên máy người chơi báo lỗi; mọi số đo dưới đây là trên máy thử không có card đồ họa.
| # | Việc | Nguyên nhân | Cách làm | Kiểm tra | Kết quả |
|---|---|---|---|---|---|
| C1 | Màn hình chớp đen liên tục khi mở game | Mất đồ họa thì trang tự tải lại sau 2,5 giây, không giới hạn: lỗi thành vòng lặp | `src/guard.js` dùng chung hai bản: dừng hẳn, báo rõ, chỉ mở lại khi bấm, lần sau mở ở mức nhẹ nhất | Làm mất đồ họa trên trang thật: 0 khung hình sau đó, 0 lần tự tải lại | Pass, chưa thử trên card NVIDIA |
| C2 | Hai, ba bản chạy cùng lúc | Không có gì chặn; bản rút gọn sau đó còn bỏ mất phần chặn (24/12) | Cửa sổ bạn vừa vào thì vẽ, cửa sổ khác nghỉ kèm một dòng chữ và chạy tiếp ngay khi bấm vào, cả khi một bên là web và một bên là Godot | `tests/guard.test.js`; hai cửa sổ thật: `tests/visual/press.mjs` | Pass bản web, bản Godot chờ chép `guard.js` khi gộp |
| C2b | Máy treo lúc mở game, lần sau lại mở đúng mức nặng đó | Không ai nhớ lần trước chết ở mức nào | Mỗi mức vẽ được thử 10 giây đầu; chết trong lúc thử thì lần sau mở thấp hơn một mức, mức hỏng để sang ngày mới thử lại | `tests/guard.test.js` | Pass, chưa thử trên máy treo thật |
| C3 | Vẽ không giới hạn trên màn hình 144 Hz, vẽ khi thẻ ẩn | Theo tần số màn hình | Khoảng 60 khung/giây, cách đều; 0 khi ẩn hoặc khi đang chơi ở cửa sổ khác | `tests/guard.test.js` | Pass |
| C4 | Mở game nặng ngay | Web vẽ 2.897 lệnh mỗi khung lúc mới mở rồi mới gộp hình | Gộp hình và biên dịch xong mới vẽ; bắt đầu ở mức 1, mượt 8 giây mới lên một mức | Đo lệnh vẽ: lúc mở 2.897 còn khoảng 530 | Pass |
| C5 | Tự đổi chất lượng làm màn hình trống một khung, tắt bóng phải biên dịch lại | Đổi cỡ sau khi vẽ; đổi loại vật liệu | Đổi cỡ ngay trước khi vẽ; bóng mờ dần bằng một con số | Xem mã, chạy thử | Pass |
| C6 | Bộ nhớ đồ họa tăng sau mỗi ván | Cảnh cũ không trả lại | Trả ngay khi đóng | Chơi đủ 7 kiểu: luôn 3 cảnh sống | Pass |
| C7 | Godot trên web: máy và card đồ họa phải chờ nhau mỗi khung | Mã trang của Godot hỏi GPU hai câu mỗi khung | `web/glue.js` tự trả lời | Phần việc của máy: 329 còn 5 ms mỗi khung | Pass, chưa biết số khung trên máy thật |

## 1k. Vòng 21 (23/12): giật lúc đang chơi, sửa tận gốc
Đo bằng `tests/perf/play.mjs` khi đi bộ qua làng ở chất lượng cao nhất, trên máy thử không có card đồ họa: số lệnh vẽ và hiệu ứng dựng thêm là thật ở mọi máy, số khung hình thì không suy ra được.
| # | Việc | Nguyên nhân | Cách làm | Trước | Sau |
|---|---|---|---|---|---|
| D1 | Godot khựng khi cây, mái nhà mờ đi lần đầu, khi chim và mây hiện ra | Card phải dựng chương trình vẽ đúng lúc cần | Dựng sẵn mỗi loại một lần lúc mở làng (`warm_up.gd`), các bộ mờ dùng chung chương trình | 12 lần dựng giữa lúc chơi | 0 |
| D2 | Godot trên web vẽ cả làng hai lượt | Lượt đo chiều sâu riêng, không có lợi với cảnh này | Tắt lượt đó ở bản web | 402 lệnh, 582 nghìn tam giác mỗi khung | 270 lệnh, 402 nghìn |
| D3 | Godot rung nhẹ dù đủ khung hình | Bước đi theo đồng hồ lệch sớm muộn từng khung | Làm đều thời gian mỗi khung, không mất giờ | | Mắt người chơi cần xem lại |
| D4 | Web vẽ từng viên sỏi, bờ ruộng, biển báo | Chưa gộp hình | Gộp hết phần đứng yên trước khi mở làng | 711 lệnh | 644 |
| D5 | Game nặng lên mà không ai biết | Không có kiểm tra | `play.mjs` (hai bản) báo hỏng khi vượt mức; `shader_kinds.gd` (Godot) đếm số loại bề mặt | | Đã thử: bỏ bản sửa ra thì cả hai bản đều báo FAIL |

Chạy lại toàn bộ: web 81/81, 7 kiểu chơi đều chạy, mất đồ họa không tự tải lại, hai thẻ không chạy cùng lúc; Godot 31/31, soi vật chắn máy quay, chạy thử làng, dân làng, trận 2v2: không lỗi.
Chưa kiểm tra: máy có card NVIDIA thật, điện thoại thật, Safari, bản Windows trên Windows thật.

## 1l. Vòng 22 (23/12): không di chuyển được, vẫn giật. Sửa từ gốc, gỡ lớp vá cũ
Máy người báo: Intel Iris Xe, 1920x1080 phóng 125%, 60 Hz, có thể đang bật bộ gõ tiếng Việt. Máy thử không có card đồ họa: số lần và số mét là thật, số khung hình không suy ra được.
| # | Lỗi | Gốc | Sửa | Trước | Sau | Bài kiểm |
|---|---|---|---|---|---|---|
| E1 | Bản Godot giật nặng ở màn hình phóng 125%, 150% | Trang của Godot 4.3 so cỡ khung vẽ với cỡ cửa sổ nhân độ phóng mà không làm tròn, nên không bao giờ khớp và tạo lại mọi khung hình (bản 4.7.2 đã làm tròn) | Trang tự đặt cỡ, chỉ khi cửa sổ đổi (`web/glue.js`) | 2 lần tạo lại mỗi khung hình | 0 | `play.mjs` chạy ở 125%, cao lẻ |
| E2 | Bấm W không đi, cả hai bản | UniKey, EVKey kiểu Telex nuốt phím W, chỉ gửi chữ ư không có vị trí phím | Chữ gửi tới được trả về đúng phím (`src/keys.js`) | 0 m trong 3 giây | đi như phím thường | `keys.test.js` |
| E3 | Máy chậm thì đi chậm | Mỗi khung hình chỉ tính tối đa 0,1 giây | Khung hình dài được đi thành nhiều bước ngắn | 4 hình/giây: 6,7 m trong 3 giây | 12,7 m | `village.test.js` |
| E4 | Hai bản đi lại khác luật: Godot đi trên mặt sông, xuyên dân làng, không bị dây quất | Luật nằm trong phần vẽ | `scripts/game/walk.gd` theo luật web | | cùng 14 ca mẫu | `walk_cases.json` |
| E5 | Mỗi bước thử cả 1.398 vật cản | Không chia ô | Chia ô | cả bộ kiểm web 160 giây | 21 giây | |
| E6 | Dữ liệu guard cũ thiếu mức vẽ: mức thành NaN, không lên không xuống | Tin dữ liệu lưu mà không kiểm | Chỉ nhận 0, 1, 2, 3 | kẹt | mức 1, vẫn lên xuống | `guard.test.js` |
| E7 | Mất card đồ họa rồi mở lại: vài giây sau tự leo lại mức vừa làm mất card | Chỉ nhớ mức, không nhớ là đã mất card | Nhớ tới khi người chơi chọn Đồ họa Cao | leo lại | ở mức 0 | `guard.test.js` |
| E8 | Màn hình 120, 144 Hz vẽ gấp đôi | Bỏ nhịp chung khi viết lại guard | Một vòng lặp chung, bỏ đều các lần làm mới; khung hình đã lâu hơn một lần làm mới thì không bỏ thêm | 144 | 72 | `guard.test.js` |

Đã gỡ khỏi `guard.js`: 15 hình/giây khi mất tiêu điểm. Khoá một thẻ và sổ ghi mức hỏng theo ngày cũng bị gỡ ở vòng này chỉ để cho gọn, không có lý do nào khác được ghi lại; 24/12 thiết kế lại, xem C2 và C2b. Giảm mức khi hơn 1/10 khung hình trễ; trước đây chịu tới khoảng 1/4 nên giật đều đều vẫn được coi là mượt.
Chưa kiểm được: máy Iris Xe thật, UniKey thật trên Windows (mô phỏng theo cách nó gửi phím), bản Windows với bộ gõ. Chưa chứng minh E1 là nguyên nhân chớp đen.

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
