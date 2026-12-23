# Kiến trúc bản web

Mỗi tầng chỉ dùng các tầng đứng trước nó. `tests/layers.test.js` canh việc này.

| Tầng | Thư mục | Việc | Không được |
|---|---|---|---|
| 1 | `src/core`, `src/games` | luật, điểm, máy chơi | biết tới màn hình, trình duyệt |
| 2 | `src/game` | ghép luật với người chơi và máy, dữ liệu làng (`village.js`), tính góc camera (`camera.js`) | vẽ |
| 3 | `src/net`, `server/` | chơi mạng, cùng luật ở tầng 1 | có luật riêng |
| 4 | `src/render` | vẽ, camera, hình 3D | quyết định thắng thua |
| 5 | `src/ui` | màn hình, nút, âm thanh, cài đặt | chứa luật |

`src/guard.js` nằm ngoài các tầng, chạy trước game: giữ nhịp khung hình, chọn mức đồ họa, dừng khi mất đồ họa. Bản Godot chép nguyên file này.

**Dữ liệu dùng chung hai bản:** làng được viết ở `src/game/village.js`, xuất sang Godot bằng `node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json`. Sửa ở web rồi xuất, không sửa tay bên Godot.

**Thêm một trò:** luật ở `src/games/<trò>.js` kèm bài kiểm, hình ở `src/render`, màn ở `src/ui`, thêm màn vào `tests/visual/shoot.mjs` và `budget.json`.

**Nợ đang có:** `render/village3d.js` quá lớn, nên tách theo việc (dựng làng, dân làng, camera, thời tiết), mỗi lần một phần, ảnh không đổi. Bốn chỗ gọi ngược từ `render` sang `ui` ghi trong bài kiểm, chỉ được giảm.
