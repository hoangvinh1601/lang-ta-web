import { normalizeDaily } from './daily.js';
// Village life: money (xu), a bag of items, garden plots, fishing, selling at the market, gifts.
// Pure data so it is testable; the screen saves it on this device.
export const ITEMS = {
  'hat-rau': { name: 'Hạt rau muống', price: 1 }, 'hat-bi': { name: 'Hạt bí đỏ', price: 2 },
  'rau-muong': { name: 'Rau muống', price: 3 }, 'bi-do': { name: 'Bí đỏ', price: 7 },
  'ca-ro': { name: 'Cá rô', price: 2 }, 'ca-tre': { name: 'Cá trê', price: 3 }, 'ca-loc': { name: 'Cá lóc', price: 5 },
  'banh-bo': { name: 'Bánh bò', price: 2 },
  soi: { name: 'Sỏi', keep: true }, 'da-quan': { name: 'Đá quan', keep: true }, // Ô ăn quan pieces, not for sale
  'trai-xoai': { name: 'Xoài chín', price: 3 }, 'bao': { name: 'Tờ báo', keep: true },
  // things for your house
  'ban-ghe': { name: 'Bộ bàn ghế gỗ', price: 8, decor: 'giua' }, 'chong-tre': { name: 'Chõng tre', price: 6, decor: 'goc-trai' },
  'ban-tho': { name: 'Bàn thờ', price: 10, decor: 'tuong-sau' }, 'tranh-dong-ho': { name: 'Tranh Đông Hồ', price: 5, decor: 'tuong-trai' },
  'binh-hoa': { name: 'Bình hoa sen', price: 3, decor: 'goc-phai' }, 'den-dau': { name: 'Đèn dầu', price: 2, decor: 'ban' },
};
export const DECOR_SLOTS = { giua: 'Giữa nhà', 'goc-trai': 'Góc trái', 'goc-phai': 'Góc phải', 'tuong-sau': 'Tường sau', 'tuong-trai': 'Tường trái', ban: 'Trên bàn' };
// Where each slot is in the room, in the house's own frame: x, height above the floor, z, turn. The lamp stands on the table, or on the floor without one.
export const SLOT_AT = { giua: [0.5, 0, -0.5, 0], 'goc-trai': [-2.0, 0, 0.5, Math.PI / 2], 'goc-phai': [2.4, 0, 1.4, 0], 'tuong-sau': [0.4, 0, -1.65, 0], 'tuong-trai': [-2.72, 1.7, -0.9, Math.PI / 2], ban: [0.9, 0.91, -0.5, 0] };
export const placed = (decor) => Object.entries(decor).map(([slot, item]) => { const [x, y, z, turn] = SLOT_AT[slot]; return { item, x, y: slot === 'ban' && !decor.giua ? 0 : y, z, turn }; });
// To play Ô ăn quan you bring your own set: 50 small stones and 2 big ones.
export const OAQ_SET = { soi: 50, 'da-quan': 2 };
export const hasOaqSet = (l) => Object.entries(OAQ_SET).every(([k, n]) => (l.bag[k] || 0) >= n);
const PILE_REGROW = 30; // seconds before a pebble pile can be picked again
export const CROPS = { 'hat-rau': { grows: 'rau-muong', seconds: 40 }, 'hat-bi': { grows: 'bi-do', seconds: 90 } };
export const SHOP = ['hat-rau', 'hat-bi', 'banh-bo', 'ban-ghe', 'chong-tre', 'ban-tho', 'tranh-dong-ho', 'binh-hoa', 'den-dau']; // what Cô Lan sells
const FISH = [['ca-ro', 0.4], ['ca-tre', 0.25], ['ca-loc', 0.12]]; // the rest is a miss

// Places to do things. kind: plot (garden), fish (riverbank / pond edge). rot: which way you face there; post: where its sign stands.
export const SPOTS = [
  ...[[-24, 18], [-21.5, 18], [-24, 20.5], [-21.5, 20.5]].map(([x, z], i) => ({ id: `plot-${i}`, kind: 'plot', x, z })),
  { id: 'fish-river', kind: 'fish', x: 36.6, z: 24, rot: Math.PI / 2 }, { id: 'fish-pond', kind: 'fish', x: 4, z: -37.8, rot: Math.PI },
  // pebble piles (5 sỏi each, grow back) and two big stones (1 đá quan each, once)
  ...[[29, -5], [35.5, -13], [36.5, 9], [36.5, -24], [18, -20], [13.5, -16]].map(([x, z], i) => ({ id: `pile-${i}`, kind: 'pile', x, z })),
  ...[[28.5, -18], [36.5, 27.5]].map(([x, z], i) => ({ id: `big-${i}`, kind: 'big', x, z })),
  // jobs and pastimes (see jobs.js)
  { id: 'plough', kind: 'plough', x: -36, z: 8.6, rot: -Math.PI / 2, post: [1.6, -1.6] }, { id: 'transplant', kind: 'transplant', x: -48, z: 15, rot: -Math.PI / 2, post: [-2.5, -1.4] },
  { id: 'buffalo', kind: 'ride', x: -31, z: 24.5 }, { id: 'paper', kind: 'paper', x: -4, z: 56 },
  { id: 'dance', kind: 'dance', x: 55, z: 10.9, rot: 0, post: [1.4, 5.1] }, { id: 'catch', kind: 'catch', x: -2.6, z: -44 },
  { id: 'rent', kind: 'rent', x: -6.2, z: 22.3 }, { id: 'build', kind: 'build', x: -31, z: -9.6 },
];
export const SPOT_NAME = {
  plot: 'Vườn rau', fish: 'Câu cá', pile: 'Đống sỏi', big: 'Đá quan', plough: 'Cày ruộng', transplant: 'Cấy lúa', ride: 'Cưỡi trâu',
  paper: 'Nhận báo đi giao', dance: 'Múa trên sân khấu', catch: 'Bắt cá bằng tay', rent: 'Nhà cho thuê', build: 'Đất xây nhà',
};
export const SPOT_RANGE = 1.8;

export const newLife = () => ({ xu: 10, bag: { 'hat-rau': 2 }, plots: {}, friends: {}, picked: {}, home: null, route: null });

export function normalizeLife(l) {
  const out = newLife();
  if (!l || typeof l !== 'object') return out;
  const d = normalizeDaily(l.daily); if (d) out.daily = d;
  if (Number.isFinite(l.xu) && l.xu >= 0) out.xu = Math.floor(l.xu);
  out.bag = {};
  for (const [k, v] of Object.entries(l.bag || {})) if (ITEMS[k] && Number.isInteger(v) && v > 0) out.bag[k] = v;
  for (const [k, v] of Object.entries(l.plots || {})) if (SPOTS.some((s) => s.id === k) && CROPS[v?.seed] && Number.isFinite(v.at)) out.plots[k] = { seed: v.seed, at: v.at };
  for (const [k, v] of Object.entries(l.friends || {})) if (Number.isInteger(v)) out.friends[k] = v;
  for (const [k, v] of Object.entries(l.picked || {})) if (Number.isFinite(v)) out.picked[k] = v;
  const h = l.home;
  if (h && (h.kind === 'rent' || h.kind === 'built') && Number.isFinite(h.at)) {
    out.home = { kind: h.kind, at: h.at, decor: {} };
    for (const [slot, item] of Object.entries(h.decor || {})) if (DECOR_SLOTS[slot] && ITEMS[item]?.decor === slot) out.home.decor[slot] = item;
  }
  if (Array.isArray(l.route?.left)) out.route = { left: l.route.left.filter((x) => typeof x === 'string').slice(0, 5), done: l.route.done | 0 };
  return out;
}

export const take = (l, item, n = 1) => { if ((l.bag[item] || 0) < n) return false; l.bag[item] -= n; if (!l.bag[item]) delete l.bag[item]; return true; };
export const give = (l, item, n = 1) => { l.bag[item] = (l.bag[item] || 0) + n; };

export function buy(l, item) {
  if (!SHOP.includes(item) || l.xu < ITEMS[item].price) return { ok: false, reason: 'Không đủ xu' };
  l.xu -= ITEMS[item].price; give(l, item);
  return { ok: true };
}

// Is a pile or big stone there to pick? Returns seconds to wait (0 = ready, Infinity = gone for good).
export function stoneWait(l, spot, now) {
  const at = l.picked[spot.id];
  if (at === undefined) return 0;
  return spot.kind === 'big' ? Infinity : Math.max(0, PILE_REGROW - (now - at));
}

export function pickStones(l, spot, now) {
  const wait = stoneWait(l, spot, now);
  if (wait === Infinity) return { ok: false, reason: 'Hòn đá này nhặt rồi' };
  if (wait > 0) return { ok: false, reason: `Đống sỏi này hết rồi, ${Math.ceil(wait)} giây nữa quay lại nhé` };
  const item = spot.kind === 'big' ? 'da-quan' : 'soi', n = spot.kind === 'big' ? 1 : 5;
  give(l, item, n); l.picked[spot.id] = now;
  return { ok: true, item, n };
}

export function sell(l, item) {
  if (ITEMS[item]?.keep) return { ok: false, reason: 'Món này giữ lại để chơi' };
  if (!take(l, item)) return { ok: false, reason: 'Không có món này' };
  l.xu += ITEMS[item].price;
  return { ok: true, xu: ITEMS[item].price };
}

// now = seconds (wall clock), so crops keep growing while you are away.
export function plotState(l, id, now) {
  const p = l.plots[id];
  if (!p) return { stage: 'empty' };
  const left = CROPS[p.seed].seconds - (now - p.at);
  return left > 0 ? { stage: 'growing', left, seed: p.seed } : { stage: 'ripe', seed: p.seed };
}

export function plant(l, id, seed, now) {
  if (plotState(l, id, now).stage !== 'empty') return { ok: false, reason: 'Ô đất đang có cây' };
  if (!CROPS[seed] || !take(l, seed)) return { ok: false, reason: 'Chưa có hạt giống, mua ở chợ nhé' };
  l.plots[id] = { seed, at: now };
  return { ok: true };
}

export function harvest(l, id, now) {
  const st = plotState(l, id, now);
  if (st.stage !== 'ripe') return { ok: false, reason: st.stage === 'growing' ? `Còn ${Math.ceil(st.left)} giây nữa mới thu hoạch được` : 'Ô đất trống' };
  const crop = CROPS[st.seed].grows;
  give(l, crop, 2); delete l.plots[id];
  return { ok: true, item: crop, n: 2 };
}

export function fish(l, rand = Math.random) {
  let r = rand();
  for (const [item, p] of FISH) { if (r < p) { give(l, item); return { ok: true, item }; } r -= p; }
  return { ok: false, reason: 'Cá sẩy mất rồi!' };
}

// A gift makes a villager like you more; every third gift they give you something back.
export function gift(l, npcId, item) {
  if (ITEMS[item]?.keep) return { ok: false, reason: 'Món này giữ lại để chơi' };
  if (!take(l, item)) return { ok: false, reason: 'Không có món này' };
  l.friends[npcId] = (l.friends[npcId] || 0) + 1;
  const back = l.friends[npcId] % 3 === 0;
  if (back) l.xu += 5;
  return { ok: true, friend: l.friends[npcId], back };
}

export const reward = (l, xu) => { l.xu += xu; };

const KEY = 'langta.life';
export function loadLife(storage = globalThis.localStorage) { try { return normalizeLife(JSON.parse(storage?.getItem(KEY) || 'null')); } catch { return newLife(); } }
export function saveLife(l, storage = globalThis.localStorage) { storage?.setItem(KEY, JSON.stringify(l)); }
