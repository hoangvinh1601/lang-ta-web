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
| `error` | `msg`: `no-room`, `full`, `started`, `bad-json`… |

Ảnh chụp `s`: `n, turn, winner, over, line[], turnLeft, board` (chuỗi số 0/1/2), `kinds[]`, `players[{id,name,team,bot,points,x,z,face,carry}]`, `items[[id,team,kind,x,z]]`.
