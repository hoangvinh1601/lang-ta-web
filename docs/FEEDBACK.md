# Góp ý của chủ dự án và cách kiểm tra

Mỗi góp ý có một cách kiểm tra cố định: test tự động (`npm test`) hoặc ảnh chụp trên trình duyệt thật.
Trước mỗi lần báo, chạy lại toàn bộ danh sách; mục nào chưa kiểm được thì ghi rõ.

| # | Góp ý | Trạng thái | Cách kiểm tra |
|---|---|---|---|
| 1 | Vào game là vào làng tham quan, không vào menu | Xong | Ảnh: màn đầu là làng |
| 2 | Không đi xuyên cây, bụi, đá, nhà, cổng, người | Xong | Test `player cannot walk into any solid thing` (mọi vật, 8 hướng) |
| 3 | Đồ vật không chồng lên nhau, không nằm trên đường | Xong | Test `solid things do not overlap`, `nothing solid stands on a road` |
| 4 | Dân làng đi lại không xuyên nhà, cây | Xong | Test `walking villagers never pass through solid things` |
| 5 | Sân Caro 3D: người không chồng lên vật phẩm/người khác | Xong | Test `players never overlap items or each other` |
| 6 | Camera không chui vào cây, tường, mái | Xong | Test `village camera never sits inside...` + ảnh đứng sát cây |
| 7 | Góc nhìn thứ nhất và thứ ba trong làng | Xong | Ảnh hai góc nhìn (nút Góc nhìn, phím V) |
| 8 | Bản đồ nhỏ ở góc, chạm để mở to | Xong | Ảnh bản đồ nhỏ và bản đồ to |
| 9 | Sông chảy, ao gợn sóng, mặt đất không phẳng một màu | Xong | Ảnh hai thời điểm khác nhau |
| 10 | Nón quai thao ra hình nón, không như cái đĩa | Xong | Ảnh nhân vật |
| 11 | Ô ăn quan: phải đi nhặt đủ 50 sỏi + 2 đá quan mới chơi | Xong | Test `Ô ăn quan set`, `every spot can be reached on foot` |
| 12 | Ô ăn quan: rải từng bước cho người chơi thấy, chọn trái/phải rõ ràng | Xong | Test `replay log` + ảnh lúc đang rải và lúc chọn hướng |
| 13 | Cờ gánh: hướng dẫn cách đi, gánh, vây | Xong | Màn Cách chơi 5 bước + ảnh |
| 14 | Ô ăn quan, Cờ gánh: không có 3D, chỉ đấu máy và PK 1-1 với người khác | Xong | Ảnh màn chọn chế độ |
| 15 | Trang phục rõ ràng (áo bà ba, áo dài…) | Một phần | Ảnh nhân vật |
| 16 | Đồ họa ít nhất cỡ Play Together | Đang làm | Đã thay cây, tre, bụi, đá, cỏ bằng Kenney Nature Kit. Chờ ảnh màu của Polygon World Vietnam, bộ Quaternius, và mô hình Meshy/Tripo cho nón lá, trâu, đình, nhân vật |
| 17 | Mỗi trò còn lại có sân 3D riêng hợp với trò | Chưa | |
| 18 | Đời sống làng: nhà, vườn, câu cá, chợ, quà… | Một phần | Test `life` |
