# Mô hình và giấy phép

| Bộ | Thư mục | Giấy phép | Ghi chú |
|---|---|---|---|
| Kenney Nature Kit 2.1 (kenney.nl) | `assets/models/kenney/` | CC0 1.0 (dùng tự do, cả thương mại; ghi công không bắt buộc) | Bản giấy phép gốc: `assets/models/kenney/License.txt`. Chỉ chép các file .glb dùng tới. |

Cảm ơn Kenney (www.kenney.nl).

## Polygon World – Vietnam (PolyOne Studio)
- Source: https://www.cgtrader.com/free-3d-models/exterior/cityscape/polygon-world-vietnam (free, "Royalty Free License (no AI)": usable in the game, not for training AI).
- The user downloaded it; we split the one diorama mesh into pieces in `assets/models/pw/` (chua-mot-cot, ruong-bac-thang, palm, tree-round, tree-tall, bush).
- The 4K palette texture is baked into one colour per face (COLOR_0), so no image ships with the game. Total about 410 KB.

## Kenney Mini Characters (CC0)
- `assets/models/people/`: 13 characters converted by `tools/people.py` (no texture, colour and clothing region per vertex), clips in `anims.glb`.

## Quaternius
- Farm Animals (CC0): the cow, turned into the buffalo by `tools/fbx2glb.mjs` (`assets/models/animals/trau.glb`).
- Stylized Nature MegaKit Standard (CC0): 26 models packed by `tools/megakit.py` into `assets/models/nature/`, small shared textures in `nature/tex/`, normal maps dropped.

## Kenney RPG Audio (CC0)
- 13 sounds as small mp3 in `assets/audio/sfx/`.

## Music (Pixabay, Pixabay Content License)
- 6 tracks the owner chose, mono 48 kbps mp3 in `assets/audio/music/`. Check the Pixabay terms before a paid release.
