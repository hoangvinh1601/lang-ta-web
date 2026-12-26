// Game modes shared by every mini-game. Outer menu: 3 styles. Inside a game: PK cá nhân or theo team.
export const STYLES = {
  classic: { name: 'Đơn truyền thống', arena: false },
  duel: { name: 'Đơn đối kháng', arena: true },
  team: { name: 'Team đối kháng', arena: true },
};
export const PK = { solo: 'PK cá nhân', team: 'PK theo team' };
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

// Games that share these modes. arena: has the 3D đối kháng field yet.
export const GAMES = {
  caro: { name: 'Caro', arena: true },
  'o-an-quan': { name: 'Ô ăn quan', arena: false },
  'co-ganh': { name: 'Cờ gánh', arena: false },
  // real-time folk games (see game/action-game.js); team: can be played by teams of 2–4
  'keo-co': { name: 'Kéo co', arena: false, action: true, team: true },
  'nem-con': { name: 'Ném còn', arena: false, action: true, team: true },
  'nhay-day': { name: 'Nhảy dây', arena: false, action: true, team: true },
};

export function makeConfig({ game = 'caro', style = 'classic', teamSize = 1, pk = 'solo', level = 1, boardSize = 15, turnSeconds = 25 } = {}) {
  if (!Object.hasOwn(GAMES, game)) throw new Error(`Unknown game: ${game}`);
  if (!Object.hasOwn(STYLES, style)) throw new Error(`Unknown style: ${style}`);
  if (!Object.hasOwn(PK, pk)) throw new Error(`Unknown pk: ${pk}`);
  const size = style === 'team' ? Math.min(4, Math.max(2, teamSize | 0)) : 1;
  return {
    game, style, pk, teamSize: size,
    level: level === 3 ? 3 : level === 2 ? 2 : 1, // 3 only for kéo co (Dễ / Vừa / Khó)
    boardSize: Math.min(19, Math.max(9, boardSize | 0)),
    turnSeconds: STYLES[style].arena && GAMES[game].arena ? turnSeconds : 0,
  };
}
