// What the player reads in a match, game by game.
//   hint    the line under the turn; hint3d: the same on the 3D board
//   button  the one big button of a real-time game
//   steps   the card before a real-time game starts
// walking about the yard while the game goes on without you, and once you do
export const ABOUT = { seat: 'Chờ bạn cờ đi thì đứng dậy dạo quanh sân một vòng cũng được', off: 'Rảnh tay thì đi một vòng quanh sân: kéo cần, hoặc <kbd>W A S D</kbd>', on: 'Dạo quanh sân, ghé bà con cổ vũ<kbd> · phím cách: nhảy · Enter: về chỗ</kbd>' };
export const HOW_TO = {
  caro: { hint: 'Chạm ô trống để đặt quân' },
  'o-an-quan': { hint: 'Chạm một ô của bạn, rồi chọn Rải trái hoặc Rải phải', hint3d: 'Nhấn ô của bạn để bốc sỏi, đưa tay sang trái hoặc phải, rồi rải theo ô sáng' },
  'co-ganh': { hint: 'Chạm quân của bạn, rồi chạm điểm vàng để đi', hint3d: 'Nhấn giữ quân của bạn, kéo tới điểm trống cạnh đó rồi thả tay' },
  'nhay-day': {
    button: 'Nhảy!', hint: 'Bấm Nhảy! ngay trước khi dây quét sát đất',
    steps: ['Hai người quay một sợi dây dài, cả hai đội cùng nhảy.', 'Bấm <b>Nhảy!</b> <kbd>(phím cách)</kbd> khi dây sắp quét sát đất (nút sáng lên là lúc nhảy).', 'Dây quay nhanh dần. Vấp dây là ra ngoài; đội còn người nhảy lâu hơn thắng.'],
  },
  'keo-co': {
    button: 'Kéo!', hint: '', // tug-hud.js has its own line by the beat ring
    steps: ['Bấm <b>Kéo!</b> <kbd>(phím cách)</kbd> đúng lúc vòng tròn khép lại "Dô!": đúng nhịp là kéo mạnh nhất.', 'Bấm loạn thì mất hơi. Hết hơi là trượt chân: giữ <b>Ghì</b> <kbd>(Shift)</kbd> để lấy hơi.', 'Thỉnh thoảng cả hai đội dừng kéo, mỗi người làm một mini game. Làm xong thì đội được thêm sức.', 'Kéo dải đỏ qua vạch 3 m về phía đội mình là thắng.'],
  },
  'nem-con': {
    button: 'Ném!', hint: 'Bấm Ném! khi kim nằm trong vùng xanh',
    steps: ['Mỗi người ném 3 lần, lần lượt từng đội. Tên người đang ném hiện to ở trên.', 'Khi tới lượt bạn, kim chạy qua lại trên thanh sức. Bấm <b>Ném!</b> <kbd>(phím cách)</kbd> khi kim nằm trong <b>vùng xanh</b>.', 'Quả còn bay lọt vòng đỏ trên ngọn tre là trúng. Đội trúng nhiều hơn thắng.'],
  },
};
