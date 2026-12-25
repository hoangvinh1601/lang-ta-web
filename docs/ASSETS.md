# Mô hình và giấy phép

| Bộ | Thư mục | Giấy phép | Ghi chú |
|---|---|---|---|
| Cây cối, hoa cỏ, đá, hàng rào | `assets/models/cay/cay.glb` | Tự làm, dựng bằng mã | `tools/plants_build.py` ở lang-ta-godot, ba mức chi tiết: tên, tên~, tên~~ |

## Nhà cửa, chùa, ruộng bậc thang

- `assets/models/vn/`: tự làm, dựng bằng `tools/village_kit.py` ở lang-ta-godot.
- Mô hình Polygon World đã gỡ ngày 23/12/2026: giấy phép CGTrader không cho để tệp ở nơi ai cũng tải được.

## Villagers (ours)
- `assets/models/rig/chibi.glb`: our own sculpt, built by `tools/chibi_build.py` in lang-ta-godot (closed pieces, one flat colour each, no pictures). Proportions follow our two Tripo chibis; the moves are Quaternius Universal Animation Library clips (CC0) re-fitted to the skeleton.

## Quaternius
- Farm Animals (CC0): the cow, turned into the buffalo by `tools/fbx2glb.mjs` (`assets/models/animals/trau.glb`).

## Kenney RPG Audio (CC0)
- Sounds as small mp3 in `assets/audio/sfx/`.

## Tự làm
- `rustle`, `knock`, `clink`, `quack`, `bark`, `moo`, `drum`, `cheer`: tổng hợp bằng `tools/sounds.py`, không lấy từ đâu.
- Động tác leo, reo, vỗ tay, la, đánh trống trong `chibi.glb`: `tools/more_clips.py` ở kho Godot. Trống hội và cờ hai đội: `src/render/tools3d.js`.

## Music (Pixabay, Pixabay Content License)
- 6 tracks the owner chose, mono 48 kbps mp3 in `assets/audio/music/`. Check the Pixabay terms before a paid release.

## Còn lại
- `assets/models/animals/cho.glb`: Shiba Inu của Quaternius (CC0), xem `cho-LICENSE.txt`.
- three.js 0.170.0 (MIT), nằm trong `vendor/three/`, chép nguyên từ gói npm (tests/security.test.js so từng byte). Máy chủ dùng `ws` (MIT).
- Mô hình Tripo (nón lá, ấm trà, gáo dừa) chỉ có ở bản Godot: CC BY 4.0, bắt buộc ghi công trong game.
- `assets/fonts/nunito.woff2`: phông Nunito (Vernon Adams và cộng sự), giấy phép SIL OFL 1.1 kèm ở `assets/fonts/OFL.txt`; cùng phông với bản Godot, cắt còn chữ Latin và tiếng Việt.
- `assets/icons/*.svg`: hình sáu trò, tự vẽ; bản Godot dùng đúng các file này.
