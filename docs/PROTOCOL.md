# Giao thức mạng (web, Godot và server dùng chung)

JSON qua WebSocket. Server giữ luật (authoritative), chạy 20 nhịp/giây.

## Client gửi lên
| t | Trường | Ý nghĩa |
|---|---|---|
| `create` | `name`, `config` | Tạo phòng. `config`: `{style, pk, teamSize, level}` |
| `join` | `room`, `name` | Vào phòng bằng mã 5 ký tự |
| `start` | | Chủ phòng bắt đầu; chỗ trống thành máy |
| `input` | `mx`, `mz`, `place` | Sân đối kháng: hướng đi (-1..1) và bấm Đặt quân |
| `place` | `cell` | Bàn cờ truyền thống: ô muốn đặt |

## Server gửi xuống
| t | Trường |
|---|---|
| `room` | `room`, `you`, `host`, `config`, `players`, `started` |
| `state` | `s` (ảnh chụp trận đầy đủ, xem `snapshot()` trong `src/net/protocol.js`) hoặc `d` (chỉ các trường đổi so với lần trước, máy khách gộp vào bản đang có), `ev` (sự kiện: `pick`, `place`, `timeout`, `mini`, `boost`). Bản đầy đủ gửi 2 giây một lần và ngay khi có người vào; số thực làm tròn 3 chữ số; trò theo lượt không gửi gì khi chưa ai đi. |
| `error` | `msg`: `no-room`, `full`, `started`, `bad-message`, `room-error` (trận hỏng, phòng đóng) |

Ảnh chụp `s`: `n, turn, winner, over, line[], turnLeft, board` (chuỗi số 0/1/2), `kinds[]`, `players[{id,name,team,bot,points,x,z,face,carry}]`, `items[[id,team,kind,x,z]]`.

## Giới hạn của máy chủ
Mọi tin đi qua `server/inbox.js`: chỉ giữ các trường ở bảng trên, đúng kiểu, đúng khoảng. Thêm trường mới thì thêm ở đó. Mức giới hạn nằm ở `LIMITS` trong `server/server.js`.
- Tin dài nhất 2 KB, nhiều nhất 200 tin mỗi giây mỗi người. Gửi dồn quá mức thì bị ngắt.
- Tên: 16 ký tự, bỏ ký tự ẩn và dấu ngoặc; trùng tên trong phòng thì thêm số.
- Máy khách phải trả lời ping (trình duyệt và Godot tự làm) và phải vào phòng trong 30 giây.
- Người rời giữa trận: máy chơi thay.
- Khi đưa lên mạng: đặt `ORIGINS=https://hoangvinh1601.github.io`, và `TRUST_PROXY=1` nếu nhà cung cấp có proxy phía trước.
