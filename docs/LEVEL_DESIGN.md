# Làng Ta – thiết kế bản đồ (vòng 13)

Làng quê Bắc Bộ 1975–2000, hoạt hình 3D sáng và ấm. Bản đồ là một đảo tròn bán kính 92 m, lũy tre bao quanh. Dữ liệu chung: `src/game/village.js` (bản Godot đọc qua `assets/data/village.json`), nên hai bản đi cùng một bản đồ và va chạm như nhau.

## Các khu
| Khu | Vị trí | Có gì | Vai trò |
|---|---|---|---|
| Cổng làng, cây đa đầu làng | nam, z 47–54 | cổng ngói "LÀNG TA", cây đa, chõng tre dưới gốc đa | điểm xuất phát, chỗ nghỉ đầu tiên |
| Đường đất chính | trục x = 0, từ cổng tới đình | đường đất, lối nhỏ từ cửa từng nhà ra đường | dẫn người chơi đi thẳng vào giữa làng |
| Xóm nhà | quanh trục chính, hai bên | nhà ngói, nhà tranh vào được; sân gạch, luống rau, cây chuối; vườn rau có rào tre và cổng | sống, giao báo, thuê nhà, trồng rau |
| Sân đình và đình | bắc, z -10 tới -26 | đình mái cong cột đỏ (vào được), sân, bàn cờ caro, bàn ô ăn quan, loa xã, xích đu | trung tâm làng, chơi trò dân gian |
| Ao làng và chùa | bắc, z -36 tới -46 | ao nông lội được, vịt, sen; chùa Một Cột, gác chuông | câu cá, bắt cá, đánh chuông |
| Ruộng lúa | tây, x -33 tới -55 | ruộng chín vàng phía bắc, mạ xanh phía nam, mương, bù nhìn | cày ruộng, cấy lúa, cưỡi trâu |
| Chợ | đông, quanh (26, 16) | 4 sạp mái vải, thúng hoa quả | mua bán |
| Sông, cầu, đường làng nghề | x 38–88 | cầu tre, lò gốm, sân khấu quan họ, sạp thư pháp, nón, tranh | thử nghề |
| Làng Bên, Xóm Chài | tây nam, đông bắc | nhà, miếu, thuyền | đi xa khám phá |
| Lũy tre | vòng ngoài | hai hàng bụi tre | ranh giới đảo |

## Tương tác với môi trường
| Tương tác | Cách làm | Godot | Web |
|---|---|---|---|
| Vào nhà | đi qua cửa (rộng 1,6 m): màn hình tối trong chớp mắt rồi hiện căn phòng, một chỗ riêng. Đứng ngoài thì nhà luôn nguyên vẹn (`src/game/door.js`) | có | có |
| Ngồi chõng, ghế | đứng gần, bấm E (nút hành động); bấm lại để đứng dậy | có | có |
| Đánh đu | xích đu cạnh sân đình; ghế đu đưa, người chơi ngồi trên ghế | có | có |
| Đánh chuông | gác chuông cạnh chùa; chuông lắc, tiếng boong | có | có |
| Leo cây hái xoài | 9 cây ăn quả; leo lên thân cây rồi xuống | có | có (đã có từ trước) |
| Lội ao | ao làng nông: đi chậm, ngập tới gối, tiếng nước | có | có |
| Mở cổng | cổng tre vườn rau tự mở khi đến gần, tự đóng khi đi qua | có | có |
| Cưỡi trâu | chỗ "Cưỡi trâu" cạnh ruộng | có | có |
| Hái quả | cùng lúc với leo cây | có | có |

## Quy tắc dựng
- Nhà cửa là bộ `vn` (lang-ta-godot/tools/village_kit.py), cây cối là bộ `cay` (tools/plants_build.py). Màu phẳng nằm ngay trên khối, không ảnh dán.
- Mỗi nhà một lô rộng 12,4 m: sân gạch trước, hàng rào dâm bụt vòng sau, chuối và cau sau nhà. Người chơi tới nhà từ phía trước, ngoài hàng rào luôn đủ chỗ cho camera. Camera vướng thì sửa bố cục hoặc luật chung, không thêm ngoại lệ cho một căn.
- Nhà: tường 6 × 4,4 m cao 2,6 m, nền cao 0,35 m kèm hiên 1,2 m, cửa 1,6 × 2,2 m, 2 cửa sổ song gỗ. Trong nhà: phản gỗ, bàn thờ, hoành phi đỏ, rương; chum nước ở hiên.
- Tường va chạm bằng hàng cọc mỏng cách 0,4 m, chừa khe cửa, để cửa luôn đi qua được; kiểm thử tự động đi vào từ cửa và không lọt qua tường bên ở mọi nhà, đình và trường.
- Ánh sáng: nắng chiều ấm, bóng không quá đậm; nền trời ấm.
- Trần vẽ ghi ở `tests/visual/budget.json`. Vật đứng yên gộp theo ô; cây có ba mức chi tiết theo khoảng cách.
