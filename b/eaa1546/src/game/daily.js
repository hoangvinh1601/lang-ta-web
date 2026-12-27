import { known, whole } from './store.js';
// Small goals for each day: three picked from the list by the date, 5 xu each and 5 more for all three.
// Kept inside the life save, so they reset on a new day and survive a reload.
export const GOALS = {
  talk: ['Trò chuyện với 3 người trong làng', 3],
  fish: ['Câu hoặc bắt được 1 con cá', 1],
  harvest: ['Thu hoạch 1 lần ở vườn rau', 1],
  game: ['Chơi xong 1 ván trò chơi dân gian', 1],
  gift: ['Tặng quà cho 1 người', 1],
  stones: ['Nhặt 10 viên sỏi', 10],
};
export const GOAL_XU = 5;
const KINDS = Object.keys(GOALS);
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

function pick(day) {
  let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out = [];
  while (out.length < 3) { const k = KINDS[h % KINDS.length]; if (!out.includes(k)) out.push(k); h = (h * 1103515245 + 12345) >>> 0; }
  return out;
}

// The goals of the day, with progress; a new day starts fresh.
export function dailyGoals(life, day = today()) {
  if (life.daily?.day !== day) life.daily = { day, kinds: pick(day), n: {}, paid: false };
  return life.daily.kinds.map((k) => ({ kind: k, text: GOALS[k][0], need: GOALS[k][1], have: Math.min(life.daily.n[k] || 0, GOALS[k][1]) }));
}

// Count an action. Returns the xu earned now (0 if nothing finished) and a line to say.
export function progress(life, kind, by = 1, day = today()) {
  const goals = dailyGoals(life, day), g = goals.find((x) => x.kind === kind);
  if (!g || g.have >= g.need) return { xu: 0 };
  life.daily.n[kind] = (life.daily.n[kind] || 0) + by;
  if (life.daily.n[kind] < g.need) return { xu: 0 };
  let xu = GOAL_XU, line = `Xong việc hôm nay: ${g.text.toLowerCase()}. +${GOAL_XU} xu`;
  if (!life.daily.paid && dailyGoals(life, day).every((x) => x.have >= x.need)) { life.daily.paid = true; xu += GOAL_XU; line += `, thêm ${GOAL_XU} xu vì xong cả ba!`; }
  life.xu += xu;
  return { xu, line };
}

export function normalizeDaily(d) {
  if (!d || typeof d.day !== 'string' || !Array.isArray(d.kinds)) return undefined;
  const kinds = [...new Set(d.kinds.filter((k) => known(GOALS, k)))]; if (kinds.length !== 3) return undefined;
  const n = {}; for (const k of KINDS) if (whole(d.n?.[k])) n[k] = whole(d.n[k]);
  return { day: d.day, kinds, n, paid: d.paid === true };
}
