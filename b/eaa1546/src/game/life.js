import { normalizeDaily, progress } from './daily.js';
import { read, write, known, whole, entries } from './store.js';
import { SPOTS, HOUSES } from './village.js';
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
export const SLOT_AT = { giua: [0.5, 0, -0.5, 0], 'goc-trai': [-2.0, 0, 0.5, Math.PI / 2], 'goc-phai': [2.5, 0, 1.65, 0], 'tuong-sau': [0.4, 0, -1.65, 0], 'tuong-trai': [-2.72, 1.7, -0.9, Math.PI / 2], ban: [0.9, 0.91, -0.5, 0] };
export const placed = (decor) => Object.entries(decor).map(([slot, item]) => { const [x, y, z, turn] = SLOT_AT[slot]; return { item, x, y: slot === 'ban' && !decor.giua ? 0 : y, z, turn }; });
// To play Ô ăn quan you bring your own set: 50 small stones and 2 big ones.
export const OAQ_SET = { soi: 50, 'da-quan': 2 };
export const hasOaqSet = (l) => Object.entries(OAQ_SET).every(([k, n]) => (l.bag[k] || 0) >= n);
export const SET_XU = 10, WIN_XU = 5; // for a full set of your own, for a match won
// Seconds from `at` till now on the wall clock. If that clock was turned back since, nobody can say: long enough.
export const since = (at, now) => (now < at ? Infinity : now - at);
const PILE_REGROW = 30; // seconds before a pebble pile can be picked again
export const CROPS = { 'hat-rau': { grows: 'rau-muong', seconds: 40 }, 'hat-bi': { grows: 'bi-do', seconds: 90 } };
export const SHOP = ['hat-rau', 'hat-bi', 'banh-bo', 'ban-ghe', 'chong-tre', 'ban-tho', 'tranh-dong-ho', 'binh-hoa', 'den-dau']; // what Cô Lan sells
const FISH = [['ca-ro', 0.4], ['ca-tre', 0.25], ['ca-loc', 0.12]]; // the rest is a miss

export const newLife = () => ({ xu: 10, bag: { 'hat-rau': 2 }, plots: {}, friends: {}, picked: {}, home: null, route: null, played: 0 }); // played: matches to the end

const HOME = { rent: 'rent', built: 'built', build: 'built' }; // 'build': how the plot itself is called, taken for a house on it
// Whatever was saved, by this version, an older one or by hand, comes out as a life the rules can go on with.
export function normalizeLife(l) {
  const out = newLife();
  if (!l || typeof l !== 'object' || Array.isArray(l)) return out;
  const d = normalizeDaily(l.daily); if (d) out.daily = d;
  if (Number.isFinite(l.xu) && l.xu >= 0) out.xu = whole(Math.floor(l.xu));
  out.bag = {};
  for (const [k, v] of entries(l.bag)) if (known(ITEMS, k) && whole(v)) out.bag[k] = whole(v);
  for (const [k, v] of entries(l.plots)) if (SPOTS.some((s) => s.id === k) && known(CROPS, v?.seed) && Number.isFinite(v.at)) out.plots[k] = { seed: v.seed, at: v.at };
  for (const [k, v] of entries(l.friends)) if (whole(v)) out.friends[k] = whole(v);
  out.played = whole(l.played);
  for (const [k, v] of entries(l.picked)) if (Number.isFinite(v)) out.picked[k] = v;
  const h = l.home;
  if (known(HOME, h?.kind) && Number.isFinite(h.at)) {
    out.home = { kind: HOME[h.kind], at: h.at, decor: {} };
    for (const [slot, item] of entries(h.decor)) if (known(DECOR_SLOTS, slot) && known(ITEMS, item) && ITEMS[item].decor === slot) out.home.decor[slot] = item;
  }
  // a paper round: only houses that still stand, and a paper in the bag for each of them
  const left = Array.isArray(l.route?.left) ? HOUSES.map((x) => x.id).filter((id) => l.route.left.includes(id)).slice(0, 3) : [];
  delete out.bag.bao; if (left.length) { out.route = { left, done: whole(l.route.done) }; out.bag.bao = left.length; }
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
  return spot.kind === 'big' ? Infinity : Math.max(0, PILE_REGROW - since(at, now));
}

export function pickStones(l, spot, now) {
  const wait = stoneWait(l, spot, now);
  if (wait === Infinity) return { ok: false, reason: 'Hòn đá này nhặt rồi' };
  if (wait > 0) return { ok: false, reason: `Đống sỏi này hết rồi, ${Math.ceil(wait)} giây nữa quay lại nhé` };
  const item = spot.kind === 'big' ? 'da-quan' : 'soi', n = spot.kind === 'big' ? 1 : 5;
  const had = hasOaqSet(l); give(l, item, n); l.picked[spot.id] = now;
  const set = !had && hasOaqSet(l); if (set) l.xu += SET_XU; // the stone that completes your own set
  return { ok: true, item, n, set };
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
  const left = CROPS[p.seed].seconds - since(p.at, now);
  return left > 0 ? { stage: 'growing', left, seed: p.seed } : { stage: 'ripe', seed: p.seed };
}

// The seed in your bag that goes into the ground next.
export const nextSeed = (l) => Object.keys(CROPS).find((k) => l.bag[k]);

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

// A match played to its end: a win pays, and it counts for today's goals. Returns what progress() says of the goal.
export function matchDone(l, won, day) { l.played++; if (won) l.xu += WIN_XU; return progress(l, 'game', 1, day); }

export const loadLife = () => normalizeLife(read('life'));
export const saveLife = (l) => write('life', l);
