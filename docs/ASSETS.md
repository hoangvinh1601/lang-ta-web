# Mô hình và giấy phép

| Bộ | Thư mục | Giấy phép | Ghi chú |
|---|---|---|---|
| Kenney Nature Kit 2.1 (kenney.nl) | `assets/models/kenney/` | CC0 1.0 (dùng tự do, cả thương mại; ghi công không bắt buộc) | Bản giấy phép gốc: `assets/models/kenney/License.txt`. Chỉ chép các file .glb dùng tới. |

Cảm ơn Kenney (www.kenney.nl).

## Polygon World – Vietnam (PolyOne Studio)
- Source: https://www.cgtrader.com/free-3d-models/exterior/cityscape/polygon-world-vietnam (free, "Royalty Free License (no AI)": usable in the game, not for training AI).
- The user downloaded it; we split the one diorama mesh into pieces in `assets/models/pw/` (chua-mot-cot, ruong-bac-thang, palm, tree-round, tree-tall, bush).
- The 4K palette texture is baked into one colour per face (COLOR_0), so no image ships with the game. Total about 410 KB.

## Villagers (ours)
- `assets/models/rig/chibi.glb`: our own sculpt, built by `tools/chibi_build.py` in lang-ta-godot (closed pieces, one flat colour each, no pictures). Proportions follow our two Tripo chibis; the moves are Quaternius Universal Animation Library clips (CC0) re-fitted to the skeleton.

## Quaternius
- Farm Animals (CC0): the cow, turned into the buffalo by `tools/fbx2glb.mjs` (`assets/models/animals/trau.glb`).
- Stylized Nature MegaKit Standard (CC0): 26 models packed by `tools/megakit.py` into `assets/models/nature/`, small shared textures in `nature/tex/`, normal maps dropped.

## Kenney RPG Audio (CC0)
- 13 sounds as small mp3 in `assets/audio/sfx/`.

## Music (Pixabay, Pixabay Content License)
- 6 tracks the owner chose, mono 48 kbps mp3 in `assets/audio/music/`. Check the Pixabay terms before a paid release.

## Còn lại
- `assets/models/animals/cho.glb`: Shiba Inu của Quaternius (CC0), xem `cho-LICENSE.txt`.
- `assets/models/vn/`: tự dựng (`tools/village_kit.py` ở lang-ta-godot), ảnh bề mặt trong `tex/` từ Poly Haven (CC0).
- three.js 0.170.0 (MIT), tải từ jsDelivr khi chơi. Máy chủ dùng `ws` (MIT).
- Mô hình Tripo (nón lá, ấm trà, gáo dừa, đôi guốc) chỉ có ở bản Godot: CC BY 4.0, bắt buộc ghi công trong game.
