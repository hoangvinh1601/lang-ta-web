// One shared set of pictures for the people who test the whole build: the map on a grid and round and in every building, every game being
// played, won and lost, the screens beside the games, and a few chains of moves. Nothing of the game is changed: the page is served as it is but for
// two lines that hand the match and the village over to this script.
//   node tests/visual/round3.mjs <out dir> map|games|phones|screens|chains|asks|more [part/of]
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, launch, open } from './browser.mjs';
import { PROPS, WALLED, TREES, NPCS, stepPlayer } from '../../src/game/village.js';

const [out, what, share = '0/1'] = process.argv.slice(2), [part, of] = share.split('/').map(Number), site = await serve(), browser = await launch(), ROOT = join(import.meta.dirname, '../..');
mkdirSync(out, { recursive: true });
const AVATAR = '{"name":"An","outfit":"ba-ba","shirt":15420221,"hat":"la"}', LIFE = readFileSync(new URL('life.json', import.meta.url), 'utf8');
const HAND = [['src/game/turn-game.js', 'return { turnGame: true', 'return globalThis.__g = { turnGame: true'], ['src/game/action-game.js', 'return { actionGame: true', 'return globalThis.__g = { actionGame: true'], ['src/game/arena.js', 'const a = { match,', 'const a = globalThis.__g = { match,'], ['src/ui/village-screen.js', 'if (at) window.langta =', 'window.langta =']];
async function start({ width = 960, height = 540, touch = false, avatar = AVATAR, life = LIFE, enter = true } = {}) {
  const ctx = await open(browser, 'about:blank', { saved: {}, width, height, touch }), { page } = ctx;
  await page.addInitScript((o) => { if (location.protocol !== 'http:') return; for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, { 'langta.avatar': avatar, 'langta.guard': '{"level":3}', 'langta.life': life });
  for (const [f, a, b] of HAND) { const text = readFileSync(join(ROOT, f), 'utf8'); if (!text.includes(a)) throw new Error(`${f}: không còn dòng để nối`); await page.route(`**/${f}`, (r) => r.fulfill({ contentType: 'text/javascript', body: text.replace(a, b) })); }
  await page.goto(site.url); await up(page); const G = tools(ctx); if (enter) { await page.click('#enter'); await G.run(0.5); } return G;
}
async function up(page) { for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 500) throw new Error('làng không mở được'); await page.waitForTimeout(100); } }
function tools({ page, close, errors }) {
  const run = (secs) => page.evaluate((n) => __step(n, 1), Math.max(1, Math.round(secs * 60)));
  const snap = async (n) => { await page.waitForTimeout(60); await page.evaluate(() => __step(2)); writeFileSync(`${out}/${n}.png`, await page.screenshot({ animations: 'disabled' })); };
  const shown = (q) => page.locator(q).first().isVisible(), aside = async (q) => { if (!(await shown(q)) && await shown('#more-btn')) await page.click('#more-btn'); await page.click(q); };
  const stand = (x, z, yaw, secs = 2) => page.evaluate(([x, z, yaw, n]) => { const { s, view } = langta; s.act = null; s.seat = null; s.lift = 0; s.player = { ...s.player, x, z, vx: 0, vz: 0, face: yaw, air: null, up: null }; s.vel = { x: 0, z: 0 }; view.view.yaw = yaw; __step(n); }, [x, z, yaw, Math.round(secs * 60)]);
  const hold = async (key, secs) => { await page.keyboard.down(key); await run(secs); await page.keyboard.up(key); };
  return { page, close, errors, run, snap, shown, aside, stand, hold };
}
const free = (x, z) => { const q = stepPlayer({ x, z, face: 0 }, 0, 0, 0.01, 0).p; return Math.hypot(q.x - x, q.z - z) < 0.05; }, deg = Math.PI / 180, n3 = (v) => `${v < 0 ? 'm' : ''}${String(Math.abs(Math.round(v))).padStart(2, '0')}`;

// ---- the map ---- a grid of 12 m, each spot looked at three ways (at the edge: along it, and out); then every building from behind, beside, its porch and inside
if (what === 'map') {
  const G = await start({ width: 640, height: 360 }), spots = []; await G.page.addStyleTag({ content: '#village > :not(#village-view), .toast { display: none !important }' });
  for (let z = -84; z <= 84; z += 12) for (let x = -84; x <= 84; x += 12) { let at = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 3], [-3, -3]].map(([a, b]) => [x + a, z + b]).find(([a, b]) => Math.abs(a) < 86 && Math.abs(b) < 86 && free(a, b)); if (!at) continue;
    const edge = Math.max(Math.abs(x), Math.abs(z)) === 84, away = Math.atan2(Math.abs(x) >= Math.abs(z) ? Math.sign(x) : 0, Math.abs(z) >= Math.abs(x) ? Math.sign(z) : 0) / deg; for (const d of edge ? [away, away + 180] : [0, 120, 240]) spots.push([`luoi x${n3(at[0])} z${n3(at[1])} h${String(Math.round((d + 720) % 360)).padStart(3, '0')}`, at[0], at[1], d]); }
  for (const p of PROPS.filter((p) => WALLED[p.kind] || ['chua', 'mieu', 'stage', 'kiln', 'terrace', 'gate'].includes(p.kind))) { const W = WALLED[p.kind] || { w: p.r * 1.6, d: p.r * 1.6 }, r = p.rot || 0, name = `nha ${p.kind} x${n3(p.x)} z${n3(p.z)}`, put = (a, b, tag, turn) => { const x = p.x + a * Math.cos(r) + b * Math.sin(r), z = p.z - a * Math.sin(r) + b * Math.cos(r); if (free(x, z)) spots.push([`${name} ${tag}`, x, z, r / deg + turn]); };
    if (WALLED[p.kind]) { put(0, 0, 'trong-nhin-vao', 180); put(0, 0.4, 'trong-nhin-ra', 0); } put(0, W.d / 2 + 0.9, 'hien', 180); put(0, W.d / 2 + 4.5, 'truoc', 180); put(0.5, -W.d / 2 - 1.6, 'sau', 0); put(W.w / 2 + 1.5, 0, 'ben', 270); }
  for (const [name, x, z, yaw] of spots.filter((_, i) => i % of === part)) { await G.stand(x, z, yaw * deg, 0.5); await G.stand(x, z, yaw * deg, 2); await G.page.evaluate(() => __step(2)); writeFileSync(`${out}/${name}.png`, await G.page.screenshot()); }
  console.log(spots.length, 'chỗ', G.errors);
}

// ---- the games ----
const NAMES = ['caro', 'o-an-quan', 'co-ganh', 'nhay-day', 'keo-co', 'nem-con'];
async function match(G, i) {
  const { page, run, shown } = G; await page.click('#menu-btn'); await page.click(`#game-cards button:nth-child(${i + 1})`); await page.click(`#modes button:nth-child(${i ? 1 : 3})`); await page.click('#vs-bot');
  for (let k = 0; k < 200 && !(await page.evaluate(() => { __step(1); return document.querySelector('#turn').innerText || document.querySelector('#howto button')?.offsetParent; })); k++) await page.waitForTimeout(50);
}
// Brings the match to its last moments: a board is played on by both sides, one of them well and one at random; elsewhere the score stands at one step from the end.
const finish = (page, won) => page.evaluate(async (won) => {
  const g = __g, side = won ? 1 : 2;
  if (g.turnGame) { const { stepTurnGame } = await import('/src/game/turn-game.js'), R = g.rules; for (const p of g.players) p.bot = true; g.rules = { ...R, ai: (s, t, l, rng) => { const m = R.legal(s, t); return t === side ? R.ai(s, t, 3, rng) : m[Math.floor(rng() * m.length)]; } }; for (let k = 0; k < 400 && !g.over; k++) stepTurnGame(g, 1); return g.winner; }
  if (g.match) { const { placePiece } = await import('/src/core/match.js'), m = g.match, row = Math.floor(m.n / 2), a = Math.floor(m.n / 2) - 2, set = (c, t, k) => { m.board[c] = t; m.kinds[c] = k; m.owners[c] = m.players.find((p) => p.team === t).id; m.moves++; }, mine = side === 1 ? 'non-la' : null, KIND = { 1: g.items.find((i) => i.team === 1)?.kind, 2: g.items.find((i) => i.team === 2)?.kind };
    m.board.fill(0); for (let k = 0; k < 4; k++) { set(row * m.n + a + k, side, KIND[side]); set((row + 2) * m.n + a + k * 2, 3 - side, KIND[3 - side]); } m.turn = side; placePiece(m, m.players.find((p) => p.team === side).id, row * m.n + a + 4, KIND[side]); return m.winner; }
  const s = g.s, bots = g.players.filter((p) => p.team !== side); if (g.config.game === 'keo-co') { s.rope = side === 1 ? -3.2 : 3.2; s.pause = 0; }
  if (g.config.game === 'nhay-day') for (const p of bots) s.out[p.id] = true;
  if (g.config.game === 'nem-con') { s.throws = []; for (let k = 0; k < g.players.length * 3 - 1; k++) { const p = g.players[k % g.players.length], hit = p.team === side && k < g.players.length * 2; s.throws.push({ player: p.id, team: p.team, hit }); p.points = s.throws.filter((x) => x.player === p.id && x.hit).length; } s.ball = null; s.turn = g.players.length * 3 - 1; }
  return 0;
}, won);
async function ended(G) { for (let k = 0; k < 40 && !(await G.shown('#result')); k++) { const b = G.page.locator('#act-btn'); if (await b.isVisible() && await b.isEnabled()) await b.click({ timeout: 500 }).catch(() => {}); await G.run(0.5); } }
const ready = async (G) => { if (await G.shown('#howto button')) await G.page.click('#howto button'); };
if (what === 'games') for (let i = 0; i < 6; i++) {
  if (i % of !== part) continue; const id = NAMES[i], G = await start(), { page, run, snap, shown, hold } = G;
  await match(G, i); await run(0.7); await snap(`${id} 1 lúc mở`); await ready(G); await run(3); await snap(`${id} 2 đang chơi`);
  if (i === 1 || i === 2) await page.evaluate(async () => { const { stepTurnGame } = await import('/src/game/turn-game.js'); const me = __g.players.find((p) => !p.bot); me.bot = true; for (let k = 0; k < 8; k++) stepTurnGame(__g, 1); me.bot = false; }); await run(9); await snap(`${id} 3 giữa ván`);
  if (id === 'keo-co') for (let k = 0; k < 8; k++) { await run(4); if (await page.evaluate(() => __g.s.pause > 0)) { await snap(`${id} 3b mini game`); break; } }
  for (const won of [true, false]) { const w = won ? 'thắng' : 'thua';
    if (await shown('#quit')) await page.click('#quit'); await run(0.3); await match(G, i); await run(0.5); await ready(G); await run(1.5); await finish(page, won); await run(0.6); await snap(`${id} ${won ? 4 : 5}a vừa ${w}`); await ended(G); await run(0.5); await snap(`${id} ${won ? 4 : 5}b bảng ${w}`); await run(2.5); await snap(`${id} ${won ? 4 : 5}c ${w} sau 3 giây`);
    if (i && !won) { await hold('d', 1.2); await page.keyboard.down('d'); await run(0.4); await snap(`${id} 6a đi quanh sân khi đã hết ván`); await page.keyboard.up('d'); }
  }
  if (i) { await page.click('#quit'); await run(0.3); await match(G, i); await run(0.5); await ready(G); await run(1); // the match ends while you are up and about
    if (id === 'nhay-day') for (let k = 0; k < 20 && !(await shown('#play .stick')); k++) await run(1); if (id === 'nem-con') await finish(page, false); if (await shown('#stroll-btn')) await page.click('#stroll-btn'); await run(0.3); await page.keyboard.down('a'); await run(1.2); await snap(`${id} 7a đang dạo, chưa hết ván`); await page.keyboard.up('a'); if (id !== 'nem-con') await finish(page, false); await ended(G); await run(0.8); await snap(`${id} 7b hết ván lúc đang dạo`); }
  console.log(id, G.errors); await G.close();
}
if (what === 'phones') for (const [size, width, height] of [['dọc', 390, 844], ['ngang', 844, 390]].filter((_, i) => i % of === part)) {
  const G = await start({ width, height, touch: true }); for (let i = 0; i < 6; i++) for (const won of [true, false]) { await match(G, i); await G.run(0.5); if (won) await G.snap(`${NAMES[i]} ${size} 1 lúc mở`); await ready(G); await G.run(2); if (won) await G.snap(`${NAMES[i]} ${size} 2 đang chơi`); await finish(G.page, won); await ended(G); await G.run(1); await G.snap(`${NAMES[i]} ${size} 3 bảng ${won ? 'thắng' : 'thua'}`); await G.page.click('#quit'); await G.run(0.3); }
  console.log(size, G.errors); await G.close();
}

// ---- the screens beside the games ----
if (what === 'screens') for (const [size, width, height, touch] of [['máy tính', 1280, 720, false], ['dọc', 390, 844, true], ['ngang', 844, 390, true]].filter((_, i) => i % of === part)) {
  const G = await start({ width, height, touch, enter: false }), { page, run, snap, aside, stand, shown } = G, shot = (n) => snap(`${size} ${n}`);
  await shot('01 mở đầu'); await page.click('#enter'); await run(1); await shot('02 vào làng'); if (await shown('#more-btn')) { await page.click('#more-btn'); await run(0.2); await shot('03 nút Thêm'); }
  await aside('#avatar-btn'); await page.waitForTimeout(400); await run(0.2); await shot('04 tạo nhân vật'); await page.evaluate(() => { const c = [...document.querySelectorAll('#creator *')].find((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (c) c.scrollTop = 1e4; }); await shot('05 tạo nhân vật, cuối trang'); await page.click('#creator .done'); await run(0.2);
  await aside('#bag-btn'); await run(0.3); await shot('06 túi đồ'); await page.keyboard.press('Escape'); await run(0.2); if (await shown('#bag')) await page.evaluate(() => { document.querySelector('#bag').hidden = true; });
  await aside('#jobs-btn'); await run(0.3); await shot('07 việc làng'); await page.keyboard.press('Escape'); await run(0.2);
  await aside('#set-btn'); await run(0.3); await shot('08 cài đặt'); await page.keyboard.press('Escape'); await run(0.2);
  await stand(-10.4, 22.3, 270 * deg); await shot('09 trong nhà mình'); await page.evaluate(() => document.querySelector('#act').click()); await run(0.5); await shot('10 trang trí nhà'); await page.keyboard.press('Escape'); await run(0.2); await stand(0, 30, Math.PI);
  await page.evaluate(() => document.querySelector('#minimap').click()); await run(0.3); await shot('11 bản đồ lớn'); await page.evaluate(() => document.querySelector('#minimap').click());
  await page.click('#menu-btn'); await run(0.2); await shot('12 chọn trò'); await page.click('#game-cards button:nth-child(1)'); await run(0.2); await shot('13 chọn cách chơi'); await page.click('#modes button:nth-child(3)'); await run(0.2); await shot('14 chọn chế độ');
  console.log(size, G.errors); await G.close();
}

// ---- one thing after another ----
if (what === 'chains') {
  const chain = async (name, f, o = {}) => { const G = await start(o); let k = 0; const shot = (n) => G.snap(`${name} ${++k} ${n}`), act = () => G.page.evaluate(() => { const b = document.querySelector('#act'); if (b.checkVisibility()) b.click(); return b.innerText; }); try { await f(G, shot, act); } catch (e) { console.log('HỎNG', name, e.message); } console.log(name, G.errors); await G.close(); };
  const boat = PROPS.find((p) => p.kind === 'boat'), beside = boat.x < 41 ? 1 : -1;
  await chain('bơi rồi lên thuyền', async (G, shot, act) => { await G.stand(37, boat.z + 5, Math.PI / 2); await shot('trên bờ'); await G.hold('w', 1.4); await shot('đang bơi'); await G.stand(boat.x + beside * 1.9, boat.z + 1.2, Math.atan2(-beside, -0.6)); await shot('bơi tới cạnh thuyền'); console.log(await act()); await G.run(1.2); await shot('trên thuyền'); await G.hold('w', 0.8); await shot('rời thuyền'); await G.run(1.5); await shot('rời thuyền sau 1,5 giây'); });
  const tree = TREES.filter((t) => t.x > 44 || t.x < 38).sort((a, b) => Math.min(Math.abs(a.x - 44), Math.abs(a.x - 38)) - Math.min(Math.abs(b.x - 44), Math.abs(b.x - 38)))[0], to = tree.x > 41 ? -1 : 1; console.log('cây gần sông', tree.kind, tree.x, tree.z);
  await chain('leo rồi nhảy xuống nước', async (G, shot, act) => { await G.stand(tree.x + to * (tree.r + 0.7), tree.z, to > 0 ? -Math.PI / 2 : Math.PI / 2); await shot('cạnh cây'); console.log(await act()); await G.run(5); await shot('trên cây'); await G.page.keyboard.press('Space'); await G.run(0.25); await shot('vừa nhảy'); await G.run(0.5); await shot('đang rơi'); await G.run(0.8); await shot('chạm'); await G.hold('w', 1); await shot('bơi tiếp'); });
  const woman = JSON.stringify({ name: 'Lan', hat: 'la', ...NPCS.find((n) => n.id === 'co-lan').look });
  await chain('bơi khi mặc đồ nữ', async (G, shot) => { await G.stand(36.5, 24, Math.PI / 2); await shot('trên bờ'); await G.hold('w', 1.6); await shot('đang bơi'); await G.run(1); await shot('nổi tại chỗ'); await G.hold('w', 3.5); await shot('sang bờ kia'); await G.run(1); await shot('đã lên bờ'); }, { avatar: woman });
  await chain('tải lại trang lúc đang bơi', async (G, shot) => { await G.stand(36.5, 24, Math.PI / 2); await G.hold('w', 1.6); await shot('đang bơi'); await G.page.reload(); await up(G.page); await shot('vừa tải lại'); await G.page.click('#enter'); await G.run(1); await shot('vào lại làng'); });
  await chain('chui dưới cầu', async (G, shot) => { await G.stand(41, 8, Math.PI); await G.run(0.5); await shot('bơi tới cầu'); await G.hold('w', 2.2); await shot('dưới cầu'); await G.hold('w', 2.5); await shot('qua cầu'); });
  await chain('chạy nhảy qua mương', async (G, shot) => { await G.stand(-60.5, -3, Math.PI / 2); await shot('lấy đà'); await G.page.keyboard.down('Shift'); await G.page.keyboard.down('w'); await G.run(0.3); await G.page.keyboard.press('Space'); await G.run(0.25); await shot('trên không'); await G.run(0.6); await shot('đã qua'); await G.page.keyboard.up('w'); await G.page.keyboard.up('Shift'); });
  await chain('ngồi xích đu rồi nhảy xuống', async (G, shot, act) => { const w = PROPS.find((p) => p.kind === 'swing'); await G.stand(w.x + 1.2, w.z + 1.2, Math.PI); console.log(await act()); await G.run(2); await shot('đang đu'); await G.page.keyboard.press('Space'); await G.run(0.3); await shot('vừa nhảy'); await G.run(1); await shot('đã xuống'); });
}

// ---- what the test groups asked for besides ---- asks.json, the same list for both builds: a few small commands, one after another
const SIZE = { pc: [960, 540, false], doc: [390, 844, true], ngang: [844, 390, true] };
if (what === 'asks') { let G = null, key = '';
  for (const q of JSON.parse(readFileSync(new URL('asks.json', import.meta.url), 'utf8')).filter((_, i) => i % of === part)) {
    const [w, h, touch] = SIZE[q.size], mine = JSON.stringify([q.size, q.avatar, q.life]); if (mine !== key || /tương tác|xu$/.test(q.name)) { if (G) await G.close(); G = await start({ width: w, height: h, touch, avatar: q.avatar ? JSON.stringify(q.avatar) : AVATAR, life: q.life ? JSON.stringify(q.life) : LIFE }); key = mine; }
    const { page, run, stand, hold, aside } = G, me = () => page.evaluate(() => { const p = langta.s.player; return { x: p.x, z: p.z, face: p.face }; }), where = (id) => page.evaluate(async (id) => { const V = await import('/src/game/village.js'), n = V.NPCS.find((n) => n.id === id), q = V.npcPos(n, langta.s.t); return { x: q.x, z: q.z, face: q.face ?? q.rot ?? 0 }; }, id), name = (l) => [q.size === 'pc' ? '' : q.size, q.name, ...l].filter(Boolean).join(' '), snap = (...l) => G.snap(name(l));
    const look = async (x, y, z, a, d, up, l) => { await page.evaluate(([x, y, z, a, d, up]) => { __step(2); document.body.classList.add('shot'); const { renderer, scene, camera } = __drawn, c = camera.clone(); c.position.set(x + Math.sin(a) * d, y + up, z + Math.cos(a) * d); c.lookAt(x, y, z); c.updateMatrixWorld(); renderer.render(scene, c); }, [x, y, z, a * deg, d, up]); writeFileSync(`${out}/${name(l)}.png`, await page.screenshot()); await page.evaluate(() => document.body.classList.remove('shot')); };
    await page.addStyleTag({ content: '.shot #village > :not(#village-view), .shot .toast { display: none !important }' });
    const DO = { stand: (x, z, d) => stand(+x, +z, d * deg), wait: (s) => run(+s), walk: (s) => hold('w', +s), snap: (...l) => snap(...l), act: () => page.evaluate(() => document.querySelector('#act').click()), hop: () => page.keyboard.press('Space'), ride: (v) => page.evaluate((v) => { langta.s.player.ride = v; }, v === '1'),
      go: async (axis, to) => { const side = Math.sign((await me())[axis] - to); await page.keyboard.down('w'); for (let k = 0; k < 90 && Math.sign((await me())[axis] - to) === side; k++) await run(0.1); await page.keyboard.up('w'); },
      race: async (s) => { await page.keyboard.down('Shift'); await page.keyboard.down('w'); await run(+s); await page.keyboard.up('w'); await page.keyboard.up('Shift'); },
      close: async (a, d, up, ...l) => { const p = await me(), y = await page.evaluate(async ([x, z]) => (await import('/src/game/village.js')).groundY(x, z) + (langta.s.lift || langta.s.player.air || 0), [p.x, p.z]); await look(p.x, y + 0.9, p.z, p.face / deg + +a, +d, up - 0.9 + 0.5, l); }, look: (x, y, z, a, d, up, ...l) => look(+x, +y, +z, +a, +d, +up, l),
      beside: async (id, turn) => { const n = await where(id); await stand(n.x + 2.4, n.z + 2.4, Math.atan2(-1, -1) + turn * deg, 0.6); }, npc: async (id, a, d, up, ...l) => { const n = await where(id); await look(n.x, 1.6, n.z, n.face / deg + +a, +d, up - 1.6, l); },
      spot: async (kind) => { const p = await page.evaluate(async (k) => (await import('/src/game/village.js')).SPOTS.find((p) => p.kind === k), kind); await stand(p.x, p.z, 0); }, meet: async (id, d) => { for (let k = 0; k < 900; k++) { const n = await where(id), p = await me(); if (Math.hypot(n.x - p.x, n.z - p.z) < +d) break; await run(0.2); } },
      door: async (x, z) => { const p = PROPS.find((p) => p.kind === 'house' && Math.hypot(p.x - x, p.z - z) < 1.5), r = p.rot || 0; await stand(p.x + Math.sin(r) * 5, p.z + Math.cos(r) * 5, r + Math.PI); }, room: async (kind, k) => { const p = PROPS.filter((p) => p.kind === kind)[k]; for (const d of [0, 90, 180, 270]) { await stand(p.x, p.z, (p.rot || 0) + d * deg); await snap(`hướng ${d}`); } },
      beds: async () => { const V = await import('../../src/game/village.js'); let k = 0; for (const b of V.PATCHES.filter((b) => b.kind === 'bed' && b.of >= 0 && !b.plot)) { const P = PROPS[b.of]; await stand(b.x, b.z, Math.atan2(b.x - P.x, b.z - P.z)); await snap(`${++k}`); } },
      burst: async (n) => { await page.keyboard.down('w'); await run(0.8); for (let k = 1; k <= n; k++) { await page.evaluate(() => __step(1)); writeFileSync(`${out}/${name([`khung ${k}`])}.png`, await page.screenshot()); } await page.keyboard.up('w'); },
      reload: async () => { await page.reload(); await up(page); }, enter: () => page.click('#enter'), panel: async (p) => { await aside({ creator: '#avatar-btn', bag: '#bag-btn' }[p]); await page.waitForTimeout(300); await run(0.2); } };
    try { for (const c of q.do.split('; ')) { const [f, ...v] = c.split(' '); await DO[f](...v); } } catch (e) { console.log('HỎNG', q.name, e.message.slice(0, 200)); }
    if (G.errors.length) console.log(q.name, G.errors.splice(0));
  }
}
// ---- the games, more of them ---- [card, way]: which button; size of the side; what to do
if (what === 'more') { const jobs = [
  ['pc', 'o-an-quan', {}, async (G, snap) => { await G.page.evaluate(() => { const g = __g; for (const i of [1, 2, 3, 4, 5]) g.s.c[i] = 0; g.s.score = { 1: 8, 2: 6 }; }); for (const k of [1, 2, 3]) { await G.run(k === 1 ? 0.05 : 0.5); await snap(`hàng mình trống ${k}`); } }],
  ['pc', 'o-an-quan', {}, async (G, snap) => { await G.page.evaluate(() => { __g.turn = 2; }); for (let k = 1; k <= 6; k++) { await G.run(0.55); await snap(`tay đang rải ${k}`); } }],
  ['pc', 'nem-con', {}, async (G, snap) => { for (const [n, power] of [['trúng', 0.55], ['hụt', 0.95]]) { await G.page.evaluate((p) => { const g = __g; g.s.ball = null; g.s.turn = 0; g.rules.act(g, g.players.find((q) => !q.bot), { power: p }); }, power); for (const k of [1, 2, 3, 4]) { await G.run(0.33); await snap(`quả còn ${n} ${k}`); } await G.run(1); } }],
  ['pc', 'caro', { way: 3 }, async (G, snap) => { await G.page.click('#cam'); await G.run(0.6); await snap('góc nhìn thứ nhất'); }], ['ngang', 'caro', { way: 3 }, async (G, snap) => { await finish(G.page, true); await G.run(0.3); await snap('5 quân thắng'); }],
  ['pc', 'co-ganh', {}, async (G, snap) => { await G.page.click('#stroll-btn'); await G.run(0.2); await G.hold('w', 1.2); await snap('dạo sát mép bàn 1'); await G.hold('d', 0.8); await snap('dạo sát mép bàn 2'); await G.hold('w', 1.6); await snap('dạo sát người cổ vũ'); }],
  ['doc', 'co-ganh', {}, async (G, snap) => { await finish(G.page, true); for (const k of [1, 2, 3]) { await G.run(0.45); await snap(`quân bị gánh đang lật ${k}`); } }],
  ['doc', 'keo-co', { way: 2, side: 3 }, async (G, snap) => { await G.run(3); await snap('4 đấu 4 giữa ván'); }], ['pc', 'nhay-day', { way: 2, side: 3 }, async (G, snap) => { await G.run(2); await snap('4 đấu 4 có người bị loại'); }],
  ['doc', 'nhay-day', { way: 2, side: 3 }, async (G, snap) => { for (let k = 1; k < 5; k++) { await G.run(0.8); await snap(`4 đấu 4 dây quét ${k}`); } if (await G.shown('#play .stick')) { await G.hold('d', 1); await snap('4 đấu 4 đang dạo, chưa hết ván'); } }],
  ['pc', 'nhay-day', {}, async (G, snap) => { await finish(G.page, true); await G.run(1); await snap('bảng thắng'); }], ['doc', 'nhay-day', {}, async (G, snap) => { await finish(G.page, true); await G.run(1); await snap('bảng thắng'); }], ['ngang', 'nhay-day', {}, async (G, snap) => { await finish(G.page, true); await G.run(1); await snap('bảng thắng'); }],
  ['doc', 'caro', { way: 1 }, async (G, snap) => { await G.page.evaluate(async () => { const M = await import('/src/core/match.js'); }); await G.run(0.5); await snap('giấy, giữa ván'); }], ['doc', 'o-an-quan', { flat: true }, async (G, snap) => { await G.page.evaluate(async () => { const { stepTurnGame } = await import('/src/game/turn-game.js'), me = __g.players.find((p) => !p.bot); me.bot = true; for (let k = 0; k < 6; k++) stepTurnGame(__g, 1); me.bot = false; }); await G.run(8); await snap('giấy, giữa ván'); }],
  ...['ghep', 'xep', 'nut'].map((kind) => ['doc', 'keo-co', { mini: kind }, async (G, snap) => { for (let k = 0; k < 40 && !(await G.page.evaluate(() => __g.s.pause > 0)); k++) await G.run(0.5); await G.run(1); await snap(`mini game ${kind}`); }]),
];
  for (const [size, id, o, f] of jobs.filter((_, i) => i % of === part)) { const [w, h, touch] = SIZE[size], G = await start({ width: w, height: h, touch }), { page } = G; try {
    if (o.mini) await page.evaluate(async (k) => { (await import('/src/game/tug.js')).TUG.MINIS.splice(0, 3, k, k, k); }, o.mini);
    await page.click('#menu-btn'); await page.click(`#game-cards button:nth-child(${NAMES.indexOf(id) + 1})`); await page.click(`#modes button:nth-child(${o.way || 1})`); if (o.side) await page.click(`[data-name="teamSize"] button:nth-child(${o.side})`); if (o.flat) await page.click('[data-name="view3d"] button:nth-child(1)'); await page.click('#vs-bot');
    for (let k = 0; k < 200 && !(await page.evaluate(() => { __step(1); return document.querySelector('#turn').innerText || document.querySelector('#howto button')?.offsetParent; })); k++) await page.waitForTimeout(50);
    await G.run(0.3); await ready(G); await G.run(id === 'nhay-day' ? 0.2 : 1); await f(G, (n) => G.snap(`${size === 'pc' ? '' : size + ' '}${id} thêm ${n}`)); } catch (e) { console.log('HỎNG', size, id, e.message.slice(0, 300)); } if (G.errors.length) console.log(id, G.errors); await G.close(); }
}
await browser.close(); site.close();
