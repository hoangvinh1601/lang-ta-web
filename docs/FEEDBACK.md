# Mọi góp ý của chủ dự án và cách kiểm tra

Gom từ mọi tin nhắn trong kênh "game" và luồng việc này. Mỗi mục có cách kiểm tra cố định: test tự động (`npm test`) hoặc
ảnh chụp trên trình duyệt thật. Trước mỗi lần báo, kiểm lại toàn bộ bảng; mục nào chưa làm hoặc chưa kiểm được thì ghi rõ.

Trạng thái: **Xong** (đã kiểm) · **Một phần** · **Chưa**

## A. Nền tảng và cách làm
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| A1 | Hai bản: web để giới thiệu, Godot để làm app thương mại | Một phần | Bản Godot mới có Caro; có link chơi trên web |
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
| B4 | Caro team: cản, phá đối thủ đặt quân | Xong | Test `shove` + nút "Xô đối thủ" (phím F) |
| B5 | Caro: hết giờ thì quân đang cầm đặt ngay ô đang đứng | Xong | Test `turn time runs out` |
| B6 | Ô ăn quan, Cờ gánh: chơi đơn với máy và PK 1-1 với người khác | Xong | Ảnh màn chọn |
| B7 | Cờ gánh 3D: bay, bốc quân, đánh cờ | Xong | Ngồi tại bàn, nhấn giữ quân bằng tay 3D, mang đi, thả xuống; tay đối thủ cũng đi như vậy. Ảnh |
| B8 | Ô ăn quan 3D: tay bốc, rải đá, đập ăn điểm | Xong | Tay 3D bốc sỏi, đưa sang trái/phải để chọn hướng, rải từng ô theo tay, bốc tiếp, đập tay để ăn. Ảnh |
| B9 | Ô ăn quan: phải đi nhặt đủ sỏi và đá quan mới chơi | Xong | Test `Ô ăn quan set` |
| B10 | Ô ăn quan: thấy từng bước rải, chọn trái/phải rõ | Xong | Test `replay log` + ảnh |
| B11 | Cờ gánh: thể hiện cách đi, gánh, vây | Xong | Màn Cách chơi + ảnh |
| B12 | Thêm nhiều trò dân gian, dân tộc Việt Nam theo khung chế độ như Caro | Xong | Kéo co, Ném còn, Nhảy dây: đấu máy, đấu đội, PK 1-1. Test `action-games` |
| B13 | Mỗi trò có sân 3D riêng hợp với trò | Một phần | Caro có sân 3D; Kéo co, Ném còn, Nhảy dây có sân riêng; Ô ăn quan, Cờ gánh có bàn 3D chơi bằng tay |

## C. Làng và đời sống
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| C1 | Vào game là tham quan làng | Xong | Ảnh |
| C2 | Làng 1975–2000 đông vui: cày, trẻ con chơi, loa xã… | Xong | Ảnh |
| C3 | Bản đồ to, nhiều làng, nhiều đường, làng nghề (gốm, quan họ, thư pháp, "viết code"), đình, nhà dân | Xong | Ảnh bản đồ to |
| C4 | Đi vào dây đang quay thì bị văng ra | Xong | Test `rope` + rung màn hình, chữ "Bị dây quất văng ra!" |
| C5 | Dân làng đang bận (nhảy dây, đọc báo, nấu cơm…) thì phải đợi xong mới nói chuyện | Xong | Test + nhãn "Đang nhảy dây · 9s" trên đầu, nút "Đợi … xong" |
| C6 | Thuê nhà | Xong | Test `house` + ảnh |
| C7 | Xây nhà | Xong | Test `house` (thợ xây 60 giây) |
| C8 | Vào nhà, trang trí nhà | Xong | Ảnh trong nhà, 6 chỗ đặt đồ |
| C9 | Trồng cây, thu hoạch | Xong | Test `life` |
| C10 | Leo cây | Xong | Test `climb` + ảnh |
| C11 | Bắt cá, câu cá | Xong | Test `catching fish by hand` |
| C12 | Bơi | Xong | Test `swim` |
| C13 | Đi cày | Xong | Test `timed work` |
| C14 | Đi cấy | Xong | Test `timed work` |
| C15 | Giao báo | Xong | Test `newspaper round` |
| C16 | Cưỡi trâu | Xong | Test `swim` (trâu không lội sông) + ảnh |
| C17 | Múa | Xong | Test `timed work` |
| C18 | Hát quan họ, hát đối | Xong | Test `quizzes` + ảnh |
| C19 | Làm thơ | Xong | Test `quizzes` |
| C20 | Kiếm tiền, giao dịch, tặng quà | Xong | Test `life` |
| C21 | Mọi việc dân làng làm thì người chơi cũng làm được | Một phần | Bảng "Việc làng": 15 việc; còn thiếu chơi diều, đuổi bắt với chó, gánh hàng, nấu cơm |

## D. Nhân vật
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| D1 | Chibi dễ thương kiểu hoạt hình, thiết kế riêng, đồ Việt (áo bà ba, áo dài, nón lá…) | Một phần | Ảnh |
| D2 | Tạo nhân vật: mặt, mắt, miệng, trang điểm | Xong | Ảnh màn tạo nhân vật |
| D3 | Nón quai thao ra hình nón | Xong | Ảnh |
| D4 | Nhà cửa và nhân vật cân đối | Xong | Nhà mới: cửa 2,3 m, tường 3 m, mái hai mái; ảnh |

## E. Hình ảnh và cảm giác điều khiển
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| E1 | 3D hoạt hình, sáng, nhiều lứa tuổi | Xong | Ảnh |
| E2 | Không đi xuyên, không chồng hình (cây, nhà, người, sân Caro) | Xong | Test va chạm |
| E3 | Camera không chui vào cây, tường | Xong | Test camera |
| E4 | Góc nhìn thứ 1 và thứ 3 trong làng | Xong | Ảnh |
| E5 | Bản đồ nhỏ | Xong | Ảnh |
| E6 | Sông chảy, đất tự nhiên | Xong | Ảnh |
| E7 | Di chuyển mượt, xoay mượt, sát tường camera không nhảy lên đỉnh đầu | Xong | Test camera + tăng tốc, quay mượt; camera trượt vào chứ không nhảy lên |
| E8 | Đồ họa ít nhất cỡ Play Together; dùng three.js cho tốt (instancing, nhân vật có hoạt ảnh, ánh sáng) | Một phần | Nhân vật Kenney có hoạt ảnh xương, trâu biết đi, bộ cây tự làm vẽ gộp theo ô, nắng chiều vàng |
| E9 | Dùng mô hình có sẵn (Kenney, Quaternius, Polygon World) và Meshy/Tripo cho đồ Việt | Một phần | nguồn từng mô hình ở `docs/ASSETS.md`; nhà, cây, chùa, ruộng bậc thang nay tự làm, bỏ Polygon World vì giấy phép |

## F. Góp ý chiều 21/12
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| F1 | Lớp mờ trên mặt nhân vật | Xong | Ảnh Ông Tư cận mặt |
| F2 | Người già có râu, nếp nhăn | Xong | Ảnh Ông Tư, Ông Đồ, Bác Chài |
| F3 | Bóng, họa tiết chỉnh chu, rõ ràng | Một phần | Bóng hết sọc, họa tiết vẽ gấp đôi độ nét; cần mô hình thật để đẹp hơn nữa |
| F4 | Bản 3D của Cờ gánh, Ô ăn quan phải chơi bằng tay 3D như ngoài đời, không phải bấm chọn | Xong | Xem B7, B8 |
| F5 | Chùa Một Cột, ruộng bậc thang, rừng | Xong | Chùa trong hồ tròn ở đầu đường đá, ruộng bậc thang đồi phía tây; test `assets.test.js` |

## G. Góp ý tối 21/12
| # | Góp ý | Trạng thái | Kiểm tra |
|---|---|---|---|
| G1 | Dùng các bộ đã tải: Kenney Mini Characters, KayKit, Quaternius Farm Animals và MegaKit, Kenney RPG Audio, nhạc Pixabay | Một phần | Trâu, tiếng động, 6 bài nhạc đã vào; cây cỏ và nhân vật nay tự làm; KayKit để dành (khác khung xương) |
| G2 | Mặt nhân vật đáng sợ (mắt xếch, sọc đỏ, da xám, miệng đen) | Xong, chờ anh xem | Mặt tròn dễ thương dùng chung (`faceParts`), bỏ quai nón đỏ trước mặt, da ấm, nón không đổ bóng lên mặt; camera không lại gần quá 2,2 m. Ảnh: screenshots/r9-mat-ba-nam.jpg |
| G3 | Hồ vuông dán trên cỏ, cầu thang chùa không khớp mặt đất | Xong, chờ anh xem | Bỏ tấm nước vuông, chùa đứng trên cột giữa hồ tròn có bờ đá; test mô hình đứng trên mặt đất. Ảnh trước và sau: r9-ao-chua-truoc.png, r9-ao-chua-sau.jpg |
| G4 | Bố cục chưa cân đối, làm theo tranh làng quê | Xong, chờ anh xem | Lũy tre quanh làng, sân gạch/sân đất, vườn rau, chuối, chum trước mỗi nhà, đường đất nối nhà ra đường, ruộng chia bờ có kênh và cầu ván, cây đa đầu làng, vịt trong ao, đồi xa thay biển, nắng chiều. Ảnh: r9-ban-do-bo-cuc.png, r9-cong-lang-cay-da.jpg, r9-san-nha.jpg, r9-ruong-kenh.jpg |
| G5 | Nhạc nền có chỗ chọn bài | Xong | Nút "Nhạc" trên thanh trên cùng: 6 bài và tắt |
| G6 | Bản Godot có link chơi thử | Một phần | https://hoangvinh1601.github.io/lang-ta-godot/ đã chạy (bản một luồng, không cần header đặc biệt); có Dạo làng: cùng bản đồ, nhà, cây, ruộng, dân làng đi lại như bản web (ảnh r9-godot-dao-lang.jpg). Còn thiếu mặt và nón, việc làng, trò chơi trong làng, bản đồ nhỏ, nhạc, cài đặt, lưu |
| G7 | Rà chức năng cơ bản của game thương mại, làm vào hai bản | Một phần | docs/COMMERCIAL.md (15 mục, có nguồn). Web: thêm Cài đặt (âm lượng, đồ họa thấp, ghi công, phiên bản, xoá dữ liệu). Godot còn thiếu cài đặt, lưu, ghi công trong game |
| G8 | Vào vai tester và người chơi, góp ý dựa trên dữ liệu thị trường | Xong | docs/PLAYTEST.md: 8 lỗi tester, 9 góp ý người chơi có nguồn |
| H1 | Camera làm mờ hay cắt cây, nhà phía trước (23/12) | Xong, chờ duyệt ảnh | Không còn vật nào trong suốt. Camera tự tìm góc khác: tests/camera.test.js, soi 390 chỗ quanh nhà (tests/visual/scan.mjs) |
| H2 | Đứng ngoài mà thấy bên trong nhà (23/12) | Xong, chờ duyệt ảnh | Căn phòng là chỗ riêng, đổi ngay trên bậc cửa (game/door.js); bài kiểm đi quanh, vào, ra cả 16 nhà ở hai bản |
| H3 | Cây cối xấu (23/12) | Góc mẫu đã duyệt, cả làng chờ duyệt ảnh | Bộ cây tự làm, ba mức chi tiết, dùng chung hai bản |
| H4 | Bản Godot giật và không đi được (23/12) | Xong, chưa đo trên máy thật | Màn hình phóng 125% dựng lại khung vẽ hai lần mỗi khung; bộ gõ Telex biến W thành ư; khung chậm làm mất quãng đường. Có bài kiểm cho từng lỗi |
| H5 | Vá chồng lên vá, game nặng dần (23/12) | Xong, chờ các nhóm soát | Rà từng file, sửa từ gốc, bỏ lớp cũ trong cùng lần sửa; mã game web 6.277 còn khoảng 5.550 dòng |
| I1 | Đi được trên mặt sông, mương (24/12) | Xong, chờ anh thử | Hình và luật đi mỗi bên giữ một danh sách nước riêng nên lệch nhau; nay chung một danh sách (`PATCHES`). Xuống sông thì để nón áo trên bờ rồi bơi, lên bờ mặc lại; mương thì lội hoặc chạy nhảy qua |
| I2 | Đi lên luống rau, ruộng không có cảm giác gì (24/12) | Xong, chờ anh thử | Rau, lúa rạp dưới chân, có tiếng, chân chậm lại, có người la; 40 giây sau cây đứng lên |
| I3 | Chưa có chạy, nhảy, vừa chạy vừa nhảy (24/12) | Xong, chờ anh thử | Shift hoặc nút Chạy; phím cách hoặc nút Nhảy |
| I4 | Chưa leo được cây bất kỳ (24/12) | Xong, chờ anh thử | Mọi cây đủ lớn: dừa, đa, cây tròn, xoài. Ở trên đó tới khi tụt hoặc nhảy xuống |
| I5 | Chơi trò dân gian thiếu đội cổ vũ, không đi lại được (24/12) | Xong, chờ anh thử | 8 người cổ vũ và trống hội ở cả sáu trò; lúc trò không cần tới mình thì đi một vòng quanh sân |
| I6 | Dân làng, đồ vật, con vật cũng phải phản ứng (24/12) | Xong, chờ anh thử | Một bảng phản ứng chung (`game/react.js`): chào, tránh, la, vỗ tay; đồ rung và kêu; vịt dạt ra, chó chạy theo |
| I7 | Nồi cơm như lưỡi liềm lơ lửng (24/12) | Xong, chờ anh thử | Nồi là nửa quả cầu rỗng, nhìn từ trên thì mất mặt trong. Nồi, thuyền, loa nay đều khép kín |
