// Game modes shared by every mini-game. Outer menu: 3 styles. Inside a game: PK cá nhân or theo team.
export const STYLES = {
  classic: { name: 'Đơn truyền thống', hint: 'Bàn cờ giấy, một chọi một với máy' },
  duel: { name: 'Đơn đối kháng', hint: 'Ra sân, tự đi tìm đồ vật làm quân', arena: true },
  team: { name: 'Team đối kháng', hint: 'Đấu đội 2, 3 hay 4 người', arena: true },
};
export const PK = { solo: 'Cá nhân: ai ghi nấy hưởng', team: 'Theo team: cả đội cùng hưởng' };
export const TEAMS = { 1: { name: 'Xanh', color: '#2f80ed' }, 2: { name: 'Đỏ', color: '#eb4b3d' } };
// Pieces are village items; each team has the same set in its own colour.
export const ITEMS = [
  { id: 'non-la', name: 'Nón lá' },
  { id: 'gao-dua', name: 'Gáo dừa' },
  { id: 'trai-buoi', name: 'Trái bưởi' },
  { id: 'con-dieu', name: 'Con diều' },
  { id: 'am-tra', name: 'Ấm trà' },
  { id: 'doi-guoc', name: 'Đôi guốc' },
];

// The games, in menu order. arena: has the 3D đối kháng yard. action: real-time (game/action-game.js), else turn by turn.
// team: can be played by teams of 2 to 4.
export const GAMES = {
  caro: { name: 'Caro', arena: true, team: true },
  'o-an-quan': { name: 'Ô ăn quan' },
  'co-ganh': { name: 'Cờ gánh' },
  'nhay-day': { name: 'Nhảy dây', action: true, team: true },
  'keo-co': { name: 'Kéo co', action: true, team: true },
  'nem-con': { name: 'Ném còn', action: true, team: true },
};

export function makeConfig({ game = 'caro', style = 'classic', teamSize = 1, pk = 'solo', level = 1, boardSize = 15, turnSeconds = 25, first = false } = {}) {
  if (!Object.hasOwn(GAMES, game)) throw new Error(`Unknown game: ${game}`);
  if (!Object.hasOwn(STYLES, style)) throw new Error(`Unknown style: ${style}`);
  if (!Object.hasOwn(PK, pk)) throw new Error(`Unknown pk: ${pk}`);
  const size = style === 'team' ? Math.min(4, Math.max(2, teamSize | 0)) : 1;
  return {
    game, style, pk, teamSize: size,
    level: level === 3 ? 3 : level === 2 ? 2 : 1, // 3 only for kéo co (Dễ / Vừa / Khó)
    ...(first && { first: true }), // the player's first match of this game: only its main thing (kéo co)
    boardSize: Math.min(19, Math.max(9, boardSize | 0)),
    turnSeconds: STYLES[style].arena && GAMES[game].arena ? turnSeconds : 0,
  };
}
