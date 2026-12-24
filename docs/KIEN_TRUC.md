# Kiến trúc bản web

Mỗi tầng chỉ dùng các tầng đứng trước nó. `tests/layers.test.js` canh việc này.

| Tầng | Thư mục | Việc | Không được |
|---|---|---|---|
| 1 | `src/core`, `src/games` | luật, điểm, máy chơi | biết tới màn hình, trình duyệt |
| 2 | `src/game` | ghép luật với người chơi và máy, dữ liệu làng (`village.js`), tính góc camera (`camera.js`) | vẽ |
| 3 | `src/net`, `server/` | chơi mạng, cùng luật ở tầng 1 | có luật riêng |
| 4 | `src/render` | vẽ, camera, hình 3D | quyết định thắng thua |
| 5 | `src/ui` | màn hình, nút, âm thanh, cài đặt | chứa luật |

`src/guard.js` nằm ngoài các tầng, chạy trước game: giữ nhịp khung hình, chọn mức đồ họa, chỉ cho một cửa sổ vẽ, dừng khi mất đồ họa. Bản Godot chép nguyên file này.

`src/game/store.js` là chỗ duy nhất đọc và ghi dữ liệu trên máy người chơi; `normalizeLife` làm sạch mọi thứ đọc lên. `ui/input.js` (`onKey`) là chỗ duy nhất nghe phím chữ. Việc hẹn lại sau trong làng dùng `after()` của `village-screen.js`, rời làng là hết. `tests/layers.test.js` canh cả ba điều này và cấm màn hình tự sửa xu, túi, nhà. three.js nằm trong `vendor/three/`.

**Dữ liệu dùng chung hai bản:** làng được viết ở `src/game/village.js`, xuất sang Godot bằng `node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json`. Cảnh làng (hình, màu, chỗ đứng) xuất bằng `node tools/export-world.mjs ../lang-ta-godot`, đường đi mẫu của camera bằng `node tools/camera-trace.mjs ../lang-ta-godot/tests/camera_same_as_web.json`. Sửa ở web rồi chạy cả ba, không sửa tay bên Godot.

**Camera và cửa nhà:** `game/camera.js` chọn góc bằng cách chấm điểm từng góc quanh người chơi, không làm mờ hay cắt vật nào. `game/door.js` giữ luật vào ra: ở ngoài chỉ thấy nhà kín, căn phòng chỉ hiện khi đang ở trong.

**Đứng lên, đụng vào, làm việc:** `FLOORS` trong `village.js` ghi độ cao của mọi thứ đứng lên được (nền nhà, cầu, sân khấu, bến câu); người chơi, dân làng và vòng dưới chân cùng đọc qua `groundY`. `FURNISHED` và `FOOT` ghi đồ đạc chắn đường. `game/acts.js` ghi động tác của từng việc làng. Bản Godot đọc cả ba từ `village.json`, không viết lại số.

**Mặt đất:** `PATCHES` và `SOIL` trong `village.js` là danh sách duy nhất của nước, bờ, luống rau, thửa ruộng; `soilAt` nói chân đang ở đâu. Hình, bước đi, bơi, lội, tiếng động và bản đồ nhỏ đều đọc nó, nên không thể có chỗ nhìn là nước mà đi được. Cây leo được (`TREES`) lấy từ chính cây đã trồng.

**Làng đáp lại:** `game/react.js` gồm các bảng: ai nói gì, làm gì khi có chuyện (`ANSWERS`), đồ vật rung và kêu (`THINGS`), đồ dùng được (`USES`), con vật (`ANIMALS`). Thêm một phản ứng là thêm một dòng. Mỗi người có thời gian nghỉ riêng, cả làng có khoảng lặng chung, nên không ai nói chồng lên ai.

**Quanh sân chơi:** `game/yard.js` ghi chỗ đứng của người cổ vũ, họ reo khi nào, và lúc nào bạn được đi lại. Nó chỉ đọc tình hình ván, không sửa luật trò nào. `render/crowd.js` dựng người, dùng chung cho cả sáu trò.

**Thêm một trò:** thêm chỗ đứng vào `STANDS`, lúc rảnh vào `atLarge`; luật ở `src/games/<trò>.js` kèm bài kiểm, hình ở `src/render`, màn ở `src/ui`, thêm màn vào `tests/visual/shoot.mjs` và `budget.json`.

**Nợ đang có:** bốn chỗ gọi ngược từ `render` sang `ui` ghi trong bài kiểm, chỉ được giảm.
