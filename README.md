# Làng Ta – bản web

Trò chơi dân gian Việt Nam, bản web nhẹ để giới thiệu. Trò đầu tiên: **Caro**, quân cờ là đồ vật làng quê màu xanh và đỏ (nón lá, gáo dừa, trái bưởi, con diều, ấm trà, đôi guốc).

**Chơi thử:** https://hoangvinh1601.github.io/lang-ta-web/

Bản đang thử: https://hoangvinh1601.github.io/lang-ta-web/thu/ · Kiến trúc: [docs/KIEN_TRUC.md](docs/KIEN_TRUC.md) · Quy trình phát hành: [docs/QUY_TRINH.md](docs/QUY_TRINH.md)

## Chế độ chơi
- **Đơn truyền thống:** bàn cờ giấy, một chọi một với máy.
- **Đơn đối kháng:** ra sân 3D, tự đi tìm đồ vật màu đội mình, đứng vào ô rồi bấm Đặt quân.
- **Team đối kháng:** 2 vs 2, 3 vs 3, 4 vs 4. Chỗ trống có máy chơi thay.
- Vào trò nào cũng chọn **PK cá nhân** (điểm theo quân của từng người trong hàng thắng, người đặt quân cuối +2) hoặc **PK theo team** (cả đội thắng mỗi người +3).

Điều khiển: WASD / mũi tên để đi, Q/E xoay, V đổi góc nhìn, Space đặt quân. Điện thoại: cần gạt, kéo màn hình để xoay, nút Đặt quân.

## Chạy trên máy
```bash
npm install
npm run serve      # http://localhost:8080
npm test           # test tự động
CHROMIUM=<chromium> node tests/perf/play.mjs web .   # báo hỏng khi lúc chơi nặng lên (cần puppeteer-core)
CHROMIUM=<chromium> node tests/visual/press.mjs   # bấm thật vào từng nút, đếm xu và đồ
npm run server     # máy chủ thử ws://localhost:8787
npm run loadtest -- 400 20 10   # 400 người, 20 giây, 10% rớt mạng rồi gửi tin hỏng
```
Chơi qua mạng: một người chạy `npm run server`, các bạn mở trang với `?server=ws://<địa-chỉ-máy>:8787`, chọn "PK 1-1 với người khác", tạo phòng rồi gửi mã. Trang mở không kèm `?server=` thì không hiện phần chơi mạng.

## Cấu trúc
```
src/core/     luật thuần, không phụ thuộc trình duyệt (caro, chế độ, trận đấu, rng)
src/game/     sân đối kháng, bot, game.js (một cửa vào cho mọi chế độ)
src/net/      session (chơi máy / chơi mạng cùng một kiểu), protocol (ảnh chụp trận)
src/render/   bàn cờ 2D, đồ vật 2D, sân 3D hoạt hình (three.js, chỉ tải khi vào sân)
src/ui/       màn hình, điều khiển, giao diện
server/       rooms.js (logic phòng, test được) + server.js (WebSocket)
tests/        node:test cho luật, trận, sân, máy chủ
tools/        loadtest, serve
docs/         PROTOCOL.md (giao thức dùng chung với bản Godot), ROADMAP.md (lộ trình)
```
Bản Godot (app thương mại): https://github.com/hoangvinh1601/lang-ta-godot

Kiểm tra tải (máy ảo, client cùng tiến trình): 400 người / 50 phòng 4v4, mỗi nhịp server trung bình ~7 ms trên ngân sách 50 ms.

Hình 3D đều dựng bằng khối cơ bản, nhân vật và đồ vật là thiết kế riêng của dự án.
