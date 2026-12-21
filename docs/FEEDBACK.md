# Mọi góp ý của chủ dự án và cách kiểm tra

Gom từ mọi tin nhắn trong kênh "game" và luồng việc này. Mỗi mục có cách kiểm tra cố định: test tự động (`npm test`) hoặc
ảnh chụp trên trình duyệt thật. Trước mỗi lần báo, kiểm lại toàn bộ bảng; mục nào chưa làm hoặc chưa kiểm được thì ghi rõ.

Trạng thái: **Xong** (đã kiểm) · **Một phần** · **Chưa**

## A. Nền tảng và cách làm
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| A1 | Hai bản: web để giới thiệu, Godot để làm app thương mại | Một phần | Bản Godot mới có Caro (chủ dự án bảo tập trung web trước) |
| A2 | Code rõ ràng, chia thư mục, dễ test, có test, chạy demo được | Xong | `npm test`, CI trên GitHub |
| A3 | Máy chủ thử tải nhiều người | Xong | `npm run loadtest` (400 người, 50 phòng) |
| A4 | Đưa lên GitHub để gửi bạn bè chơi thử | Xong | Link GitHub Pages |
| A5 | Chơi qua mạng với bạn bè thật (không dùng Supabase) | Một phần | Máy chủ chạy được; chưa có chỗ host miễn phí |

## B. Chế độ chơi
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| B1 | Ngoài menu: Đơn truyền thống, Đơn đối kháng, Team đối kháng (2v2, 3v3, 4v4) | Xong | Ảnh màn chọn chế độ Caro |
| B2 | Trong game chọn PK cá nhân hay theo team | Xong | Test `match` |
| B3 | Quân cờ là đồ vật làng quê xanh/đỏ, phải đi tìm | Xong | Test `arena` |
| B4 | Caro team: cản, phá đối thủ đặt quân | | Test `shove` + ảnh |
| B5 | Caro: hết giờ thì quân đang cầm đặt ngay ô đang đứng | | Test `turn time runs out` |
| B6 | Ô ăn quan, Cờ gánh: chơi đơn với máy và PK 1-1 với người khác | Xong | Ảnh màn chọn |
| B7 | Cờ gánh 3D: bay, bốc quân, đánh cờ | | Ảnh |
| B8 | Ô ăn quan 3D: tay bốc, rải đá, đập ăn điểm | | Ảnh |
| B9 | Ô ăn quan: phải đi nhặt đủ sỏi và đá quan mới chơi | Xong | Test `Ô ăn quan set` |
| B10 | Ô ăn quan: thấy từng bước rải, chọn trái/phải rõ | Xong | Test `replay log` + ảnh |
| B11 | Cờ gánh: thể hiện cách đi, gánh, vây | Xong | Màn Cách chơi + ảnh |
| B12 | Thêm nhiều trò dân gian, dân tộc Việt Nam theo khung chế độ như Caro | | Ảnh danh sách trò + test |
| B13 | Mỗi trò có sân 3D riêng hợp với trò | | |

## C. Làng và đời sống
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| C1 | Vào game là tham quan làng | Xong | Ảnh |
| C2 | Làng 1975–2000 đông vui: cày, trẻ con chơi, loa xã… | Xong | Ảnh |
| C3 | Bản đồ to, nhiều làng, nhiều đường, làng nghề (gốm, quan họ, thư pháp, "viết code"), đình, nhà dân | Xong | Ảnh bản đồ to |
| C4 | Đi vào dây đang quay thì bị văng ra | | Test `rope` + ảnh |
| C5 | Dân làng đang bận (nhảy dây, đọc báo, nấu cơm…) thì phải đợi xong mới nói chuyện | | Test + ảnh nhãn "đang bận" |
| C6 | Thuê nhà | | Test `home` + ảnh |
| C7 | Xây nhà | | Test `home` + ảnh |
| C8 | Vào nhà, trang trí nhà | | Ảnh trong nhà |
| C9 | Trồng cây, thu hoạch | Xong | Test `life` |
| C10 | Leo cây | | Ảnh |
| C11 | Bắt cá, câu cá | | Test + ảnh |
| C12 | Bơi | | Ảnh |
| C13 | Đi cày | | Ảnh |
| C14 | Đi cấy | | Ảnh |
| C15 | Giao báo | | Test + ảnh |
| C16 | Cưỡi trâu | | Ảnh |
| C17 | Múa | | Ảnh |
| C18 | Hát quan họ, hát đối | | Ảnh |
| C19 | Làm thơ | | Ảnh |
| C20 | Kiếm tiền, giao dịch, tặng quà | Xong | Test `life` |
| C21 | Mọi việc dân làng làm thì người chơi cũng làm được | | Bảng "Việc làng" |

## D. Nhân vật
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| D1 | Chibi dễ thương kiểu hoạt hình, thiết kế riêng, đồ Việt (áo bà ba, áo dài, nón lá…) | Một phần | Ảnh |
| D2 | Tạo nhân vật: mặt, mắt, miệng, trang điểm | Xong | Ảnh màn tạo nhân vật |
| D3 | Nón quai thao ra hình nón | Xong | Ảnh |
| D4 | Nhà cửa và nhân vật cân đối | | Test tỉ lệ + ảnh |

## E. Hình ảnh và cảm giác điều khiển
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| E1 | 3D hoạt hình, sáng, nhiều lứa tuổi | Xong | Ảnh |
| E2 | Không đi xuyên, không chồng hình (cây, nhà, người, sân Caro) | Xong | Test va chạm |
| E3 | Camera không chui vào cây, tường | Xong | Test camera |
| E4 | Góc nhìn thứ 1 và thứ 3 trong làng | Xong | Ảnh |
| E5 | Bản đồ nhỏ | Xong | Ảnh |
| E6 | Sông chảy, đất tự nhiên | Xong | Ảnh |
| E7 | Di chuyển mượt, xoay mượt, sát tường camera không nhảy lên đỉnh đầu | | Test camera + ảnh |
| E8 | Đồ họa ít nhất cỡ Play Together; dùng three.js cho tốt (instancing, nhân vật có hoạt ảnh, ánh sáng) | | Ảnh |
| E9 | Dùng mô hình có sẵn (Kenney, Quaternius, Polygon World) và Meshy/Tripo cho đồ Việt | Một phần | `docs/ASSETS.md` |
