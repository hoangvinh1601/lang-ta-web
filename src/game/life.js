// Village life: money (xu), a bag of items, garden plots, fishing, selling at the market, gifts.
// Pure data so it is testable; the screen saves it on this device.
export const ITEMS = {
  'hat-rau': { name: 'Hạt rau muống', price: 1 }, 'hat-bi': { name: 'Hạt bí đỏ', price: 2 },
  'rau-muong': { name: 'Rau muống', price: 3 }, 'bi-do': { name: 'Bí đỏ', price: 7 },
  'ca-ro': { name: 'Cá rô', price: 2 }, 'ca-tre': { name: 'Cá trê', price: 3 }, 'ca-loc': { name: 'Cá lóc', price: 5 },
  'banh-bo': { name: 'Bánh bò', price: 2 },
};
export const CROPS = { 'hat-rau': { grows: 'rau-muong', seconds: 40 }, 'hat-bi': { grows: 'bi-do', seconds: 90 } };
export const SHOP = ['hat-rau', 'hat-bi', 'banh-bo']; // what Cô Lan sells
const FISH = [['ca-ro', 0.4], ['ca-tre', 0.25], ['ca-loc', 0.12]]; // the rest is a miss

// Places to do things. kind: plot (garden), fish (riverbank / pond edge).
export const SPOTS = [
  ...[[-24, 14], [-21.5, 14], [-24, 16.5], [-21.5, 16.5]].map(([x, z], i) => ({ id: `plot-${i}`, kind: 'plot', x, z })),
  { id: 'fish-river', kind: 'fish', x: 36.6, z: 22 }, { id: 'fish-pond', kind: 'fish', x: 4, z: -37.8 },
];
export const SPOT_RANGE = 1.8;

export const newLife = () => ({ xu: 10, bag: { 'hat-rau': 2 }, plots: {}, friends: {} });

export function normalizeLife(l) {
  const out = newLife();
  if (!l || typeof l !== 'object') return out;
  if (Number.isFinite(l.xu) && l.xu >= 0) out.xu = Math.floor(l.xu);
  out.bag = {};
  for (const [k, v] of Object.entries(l.bag || {})) if (ITEMS[k] && Number.isInteger(v) && v > 0) out.bag[k] = v;
  for (const [k, v] of Object.entries(l.plots || {})) if (SPOTS.some((s) => s.id === k) && CROPS[v?.seed] && Number.isFinite(v.at)) out.plots[k] = { seed: v.seed, at: v.at };
  for (const [k, v] of Object.entries(l.friends || {})) if (Number.isInteger(v)) out.friends[k] = v;
  return out;
}

const take = (l, item, n = 1) => { if ((l.bag[item] || 0) < n) return false; l.bag[item] -= n; if (!l.bag[item]) delete l.bag[item]; return true; };
const give = (l, item, n = 1) => { l.bag[item] = (l.bag[item] || 0) + n; };

export function buy(l, item) {
  if (!SHOP.includes(item) || l.xu < ITEMS[item].price) return { ok: false, reason: 'Không đủ xu' };
  l.xu -= ITEMS[item].price; give(l, item);
  return { ok: true };
}

export function sell(l, item) {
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
