// What the player reads in a match, game by game.
//   hint    the line under the turn (the 3D boards speak for themselves: board3d.js, saying)
//   button  the one big button of a real-time game
//   steps   the card before a real-time game starts; or steps(config), by what the match is made of
// walking about the yard while the game goes on without you, and once you do
export const ABOUT = { seat: 'Chờ bạn cờ đi thì đứng dậy dạo quanh sân một vòng cũng được', off: 'Rảnh tay thì đi một vòng quanh sân: kéo cần<kbd> hoặc W A S D</kbd>', on: 'Dạo quanh sân, ghé bà con cổ vũ<kbd> · phím cách: nhảy · Enter: về chỗ</kbd>' };
export const HOW_TO = {
  caro: { hint: 'Xếp 5 quân thẳng hàng là thắng. Chạm ô trống để đặt' },
  'o-an-quan': { hint: 'Chạm một ô của bạn, rồi chọn Rải trái hoặc Rải phải' },
  'co-ganh': { hint: 'Chạm quân của bạn, rồi chạm điểm vàng để đi' },
  'nhay-day': {
    button: 'Nhảy!', hint: 'Bấm Nhảy! ngay trước khi dây quét sát đất',
    steps: ({ level }) => ['Hai người quay một sợi dây dài, cả hai đội cùng nhảy.', 'Bấm <b>Nhảy!</b> <kbd>(phím cách)</kbd> khi dây sắp quét sát đất (nút sáng lên là lúc nhảy).', `Dây quay nhanh dần. ${level === 1 ? 'Bạn có 3 mạng, vấp ba lần là ra ngoài' : 'Vấp dây là ra ngoài'}; đội còn người nhảy lâu hơn thắng.`],
  },
  'keo-co': {
    button: 'Kéo!', hint: '', // tug-hud.js has its own line over the bar
    steps: ({ first, level }) => ['Chấm tròn chạy trên thanh. Bấm <b>Kéo!</b> <kbd>(phím cách)</kbd> khi chấm nằm trong <b>ô xanh</b>: mỗi nhịp một lần.', 'Kéo dải đỏ qua vạch 3 m về phía đội bạn là thắng. Hết 45 giây thì đội đang lợi hơn thắng.',
      'Giữa trận có <b>mini game</b>: hai đội nghỉ kéo, bạn làm xong thì đội được thêm sức, chưa xong cũng không sao.',
      ...(first ? ['Bấm trúng hai nhịp thì trận mới bắt đầu, cứ thử thoải mái.'] : level > 1 ? ['Kéo thì mệt. Hết hơi là trượt chân: giữ <b>Ghì</b> <kbd>(Shift)</kbd> để lấy hơi.'] : [])],
  },
  'nem-con': {
    button: 'Ném!', hint: 'Bấm Ném! khi kim nằm trong vùng xanh',
    steps: ['Mỗi người ném 3 lần, lần lượt từng đội. Tên người đang ném hiện to ở trên.', 'Khi tới lượt bạn, kim chạy qua lại trên thanh sức. Bấm <b>Ném!</b> <kbd>(phím cách)</kbd> khi kim nằm trong <b>vùng xanh</b>.', 'Quả còn bay lọt vòng đỏ trên ngọn tre là trúng. Đội trúng nhiều hơn thắng.'],
  },
};
