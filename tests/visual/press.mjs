// Presses the real buttons of the real page: talking, bag, market, house, settings, a match and its result, a room.
//   [PART=0/2] node tests/visual/press.mjs [words of the checks to run]
// The clock is the test's own (browser.mjs), so waiting costs nothing and every run is the same.
import { serve, launch, open, ownClock } from './browser.mjs';
import { startServer } from '../../server/server.js';
import { NPCS, PROPS, SPOTS, RADIUS } from '../../src/game/village.js';
import { FRUIT_TREES } from '../../src/game/jobs.js';

const only = process.argv.slice(2).join(' '), site = await serve(), browser = await launch(), checks = [];
const check = (name, how, f) => { if (name.includes(only)) checks.push([name, how, f]); };
const is = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: ${JSON.stringify(got)}, phải là ${JSON.stringify(want)}`); };
const LEM = NPCS.find((n) => n.game === 'caro'), NAM = NPCS.find((n) => n.id === 'ba-nam'), SHOP = NPCS.find((n) => n.shop);
const at = (id) => { const s = SPOTS.find((x) => x.id === id); return [s.x, s.z]; };
const SECOND = { 'langta.keo-co': '1' }; // Kéo co after the first match, which waits for the player and has no mini games
const PLOT = PROPS.find((p) => p.kind === 'build-plot');

// how: { life, where: [x, z], query, before, opening }. The player stands in the village, with a character of their own. opening: runs in the page before the game does.
async function play({ life, where = [0, 30], query = '', before, opening, saved = {}, size = [1280, 720], touch = false, dpr = 1 } = {}) {
  const p = await open(browser, `${site.url}?at=${where}${query}`, { saved: before ? {} : { 'langta.avatar': '{"name":"An"}', 'langta.guard': '{"level":0}', ...(life ? { 'langta.life': JSON.stringify({ xu: 10, bag: {}, ...life }) } : {}), ...saved }, before: before || opening, width: size[0], height: size[1], touch, dpr });
  const { page } = p, outside = []; page.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  const go = {
    ...p, outside,
    run: (secs) => page.evaluate((n) => __step(n, 0), Math.round(secs * 60)),
    text: (q) => page.locator(q).first().textContent(),
    shown: (q) => page.locator(q).first().isVisible(),
    press: async (q) => { await page.locator(q).first().click({ timeout: 20000 }); await page.evaluate(() => __step(2, 0)); },
    life: () => page.evaluate(() => JSON.parse(JSON.stringify(langta.life))),
    box: (q) => page.evaluate((q) => { const b = [...document.querySelectorAll(q)].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect()); return b.length && [Math.min(...b.map((r) => r.left)), Math.min(...b.map((r) => r.top)), Math.max(...b.map((r) => r.right)), Math.max(...b.map((r) => r.bottom))].map(Math.round); }, q),
    resize: async (width, height) => { await page.setViewportSize({ width, height }); size = [width, height]; },
    fits: async (q) => { const b = await go.box(q); if (!b || b[0] < 0 || b[1] < 0 || b[2] > size[0] || b[3] > size[1]) throw new Error(`${q} nằm ở ${b}, màn ${size}`); return b; },
    stand: async (x, z) => { await page.evaluate(([x, z]) => { langta.s.player = { ...langta.s.player, x, z, vx: 0, vz: 0 }; __step(3, 0); }, [x, z]); },
    beside: async (n) => { const [x, z] = await page.evaluate(async (id) => { const V = await import('/src/game/village.js'), q = V.npcPos(V.NPCS.find((n) => n.id === id), langta.s.t); return [q.x, q.z]; }, n.id); for (const [a, b] of [[1.4, 0], [0, 1.4], [-1.4, 0], [0, -1.4]]) { await go.stand(x + a, z + b); if ((await go.text('#talk')).includes(n.name) && await go.shown('#talk')) return; } throw new Error(`không đứng cạnh ${n.name} được`); },
    until: async (f) => { for (let i = 0; !(await page.evaluate(f)); i++) { if (i > 200) throw new Error(`đợi mãi không thấy: ${f}`); await page.evaluate(() => __step(1, 0)); await page.waitForTimeout(50); } }, // the page's own timers stand still between steps
    screen: () => page.evaluate(() => [...document.querySelectorAll('.screen')].filter((s) => !s.hidden).map((s) => s.id).join() || 'village'),
    told: async (what) => { let t = ''; for (let i = 0; i < 60 && !what.test(t); i++) { t = await page.evaluate(() => { const t = document.querySelector('#toast'); return t.hidden ? '' : t.textContent; }); await page.waitForTimeout(50); } if (!what.test(t)) throw new Error(`báo: "${t}"`); },
  };
  for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 200) throw new Error('làng không mở được'); await page.waitForTimeout(100); }
  if (!before) { await go.press('#enter'); await go.run(0.5); }
  return go;
}

// ---------- typing ----------
check('gõ chữ vào ô báo lỗi thì chỉ là gõ chữ', {}, async (g) => {
  await g.beside(LEM); await g.press('#set-btn');
  await g.page.click('[data-bug]'); await g.page.keyboard.type('wasd vi sao'); const from = await g.page.evaluate(() => [langta.s.player.x, langta.s.player.z, langta.view.view.firstPerson]);
  await g.page.keyboard.down('s'); await g.run(1); await g.page.keyboard.up('s'); await g.run(1);
  is(await g.page.inputValue('[data-bug]'), 'wasd vi saos', 'chữ trong ô');
  is(await g.page.evaluate(() => [langta.s.player.x, langta.s.player.z, langta.view.view.firstPerson]), from, 'chỗ đứng và góc nhìn'); is(await g.screen(), 'village', 'màn');
});
// ---------- where to go ----------
check('người mới: có dấu trên đầu người được chỉ và trên bản đồ, cầm dọc đi thẳng từ cổng là gặp', { life: {}, where: [0, 46], size: [390, 844], touch: true }, async (g) => {
  const marks = () => g.page.evaluate(() => langta.jobs.marks().map((m) => m.who?.id || [m.x, m.z, m.y])), gems = () => g.page.evaluate(() => langta.view.gems.children.filter((g) => g.visible).map((g) => g.position.toArray())); await g.run(1.2);
  is(await marks(), ['ti-lem'], 'đi tới'); const at = LEM.move, [[x, y, z]] = await gems(); is([x, z, y > 2.5 && y < 3], [at.x, at.z, true], 'dấu trên đầu');
  is(await g.page.evaluate(([x, z, R]) => { const c = document.querySelector('#minimap'), k = c.width / 2, s = c.width / (R * 2 + 8); return [...c.getContext('2d').getImageData(Math.round(k + x * s), Math.round(k + z * s), 1, 1).data].slice(0, 3); }, [at.x, at.z, RADIUS]), [255, 179, 0], 'dấu trên bản đồ');
  await g.page.keyboard.down('w'); let met = false; for (let i = 0; i < 80 && !met; i++) { await g.run(0.25); met = await g.shown('#talk') && /với Tí Lém/.test(await g.text('#talk')); } await g.page.keyboard.up('w'); is([met, await gems()], [true, []], 'đi thẳng thì có nút chơi với Tí Lém, tới nơi thì dấu thôi che');
  const go = async (f) => { await g.page.evaluate(f); await g.run(1.2); return marks(); }; const spot = (id) => { const s = SPOTS.find((q) => q.id === id); return [[s.x, s.z, 3.4]]; };
  is(await go(() => { langta.life.played = 1; langta.life.xu = 5; }), [], 'kiếm xu: nơi nào cũng được'); is(await go(() => { langta.life.xu = 20; }), spot('rent'), 'thuê nhà');
  is(await go(() => { langta.life.home = { kind: 'rent', at: 0, decor: {} }; }), ['co-lan'], 'mua đồ'); is((await go(() => { langta.life.bag = { 'den-dau': 1 }; }))[0][2], 7, 'về nhà');
  is(await go(() => { langta.life.home.decor = { giua: 'ban-ghe' }; const d = new Date(); langta.life.daily = { day: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, kinds: ['fish', 'talk', 'gift'], n: {} }; }), spot('fish-river'), 'việc hôm nay');
});
// ---------- what was begun in the village ends when you leave it ----------
check('rời làng thì lời mời chơi hết hiệu lực', {}, async (g) => {
  await g.beside(LEM); await g.press('#talk'); await g.run(0.3); await g.press('#avatar-btn'); await g.run(3); is(await g.screen(), 'creator', 'màn');
});
check('ô xem nhân vật chỉ đặt lại khung vẽ khi cửa sổ đổi cỡ', {}, async (g) => {
  await g.press('#avatar-btn'); const n = [];
  for (const [w, h] of [[1280, 720], [1366, 768], [1111, 697], [900, 611]]) { if (w !== 1280) { await g.page.evaluate(() => { window.told = new Promise((ok) => addEventListener('resize', ok, { once: true })); }); await g.page.setViewportSize({ width: w, height: h }); await g.page.evaluate(() => window.told); } await g.run(1); n.push(await g.page.evaluate(() => { const P = HTMLCanvasElement.prototype, d = Object.getOwnPropertyDescriptor(P, 'width'); let n = 0; Object.defineProperty(P, 'width', { ...d, set(v) { n++; d.set.call(this, v); } }); __step(30, 0); Object.defineProperty(P, 'width', d); return n; })); }
  is(n, [0, 0, 0, 0], 'số lần đặt lại');
});
check('nói chuyện hai lần vẫn chỉ mời một lần', {}, async (g) => {
  await g.beside(LEM); await g.press('#talk'); await g.run(0.8); await g.press('#talk'); await g.run(0.45); if (await g.screen() === 'village') await g.run(0.8); is(await g.screen(), 'home', 'màn');
  await g.press('#modes button'); await g.run(2); is(await g.screen(), 'setup', 'màn');
});
check('đang câu cá mà rời làng thì thôi câu', { life: {}, where: at('fish-river') }, async (g) => {
  await g.press('#act'); await g.run(0.5); await g.press('#avatar-btn'); await g.run(5); await g.press('#creator .done'); await g.run(1);
  is([await g.text('#act'), (await g.life()).bag], ['Câu cá', {}], 'nút và túi');
});
check('leo cây rồi bỏ đi thì không có xoài', { life: {}, where: [FRUIT_TREES[1].x + 1.6, FRUIT_TREES[1].z] }, async (g) => {
  is(await g.text('#act'), 'Leo cây hái xoài', 'nút'); await g.press('#act'); await g.run(0.4); await g.page.keyboard.down('KeyS'); await g.run(0.5); await g.page.keyboard.up('KeyS'); await g.run(4); is((await g.life()).bag, {}, 'túi');
  await g.stand(FRUIT_TREES[1].x + 1.6, FRUIT_TREES[1].z); await g.press('#act'); await g.run(4); is((await g.life()).bag, { 'trai-xoai': 2 }, 'túi khi leo xong');
});
// ---------- what you do to the village, and what it does back ----------
const YOU = () => { const p = langta.s.player; return { x: p.x, z: p.z, swim: !!p.swim, wade: !!p.wade, on: p.on, air: p.air ?? 0, lift: langta.s.lift || 0, speed: langta.s.speed || 0 }; }, SAID = () => [...document.querySelectorAll('#village .bubble')].filter((e) => !e.hidden).map((e) => e.textContent);
const heard = async (g, what, secs = 3) => { for (let i = 0; i < secs * 5; i++) { const s = (await g.page.evaluate(SAID)).find((t) => what.test(t)); if (s) return s; await g.run(0.2); } throw new Error(`không ai nói ${what}`); };
check('ra sông thì bơi, áo nón để lại trên bờ, lên bờ mặc lại', { life: {}, where: [35.5, 22] }, async (g) => {
  await g.page.evaluate(() => { langta.view.view.yaw = Math.PI / 2; }); const pile = () => g.page.evaluate(() => { __step(1, 1); return __drawn.scene.children.some((o) => o.isGroup && o.visible && o.children.length >= 2 && o.children.every((m) => m.isMesh) && Math.hypot(o.position.x - 37, o.position.z - 22) < 3 && o.children.some((m) => m.geometry.type === 'BoxGeometry')); });
  await g.page.keyboard.down('KeyW'); let wet = null; for (let i = 0; i < 30 && !wet; i++) { await g.run(0.2); const y = await g.page.evaluate(YOU); if (y.swim) wet = y; } if (!wet) throw new Error('không thấy bơi'); await g.run(0.3); is(await pile(), true, 'áo nón trên bờ');
  for (let i = 0; i < 40 && (await g.page.evaluate(YOU)).swim; i++) await g.run(0.2); await g.run(0.5); await g.page.keyboard.up('KeyW'); const y = await g.page.evaluate(YOU); is([y.x > 44, y.swim, await pile()], [true, false, false], 'sang tới bờ kia');
});
check('giẫm luống rau: rau rạp, có người la', { life: {}, where: [-13.6, -1] }, async (g) => {
  await g.page.evaluate(() => { langta.view.view.yaw = Math.PI; }); await g.page.keyboard.down('KeyW'); await g.run(0.8); await g.page.keyboard.up('KeyW'); is((await g.page.evaluate(YOU)).on, 'bed', 'đang đứng'); await heard(g, /rau/i); if (!(await g.page.evaluate(() => langta.s.prints.length))) throw new Error('rau không rạp');
  await g.run(8); await g.page.evaluate(() => { const { s, view } = langta; s.player = { ...s.player, x: -6.1, z: 40.2, vx: 0, vz: 0 }; view.view.yaw = 0; }); await g.run(1); await g.page.keyboard.down('KeyW'); await g.run(0.9); await g.page.keyboard.up('KeyW'); is((await g.page.evaluate(YOU)).on, 'bed', 'luống sau lưng chủ'); await heard(g, /rau/i); // the owner may stand behind you
});
check('giẫm rau nhà mình thuê thì không bị la là rau người ta', { life: { home: { kind: 'rent', at: 0, decor: {} } }, where: [0, 30] }, async (g) => {
  const at = await g.page.evaluate(async () => { const V = await import('/src/game/village.js'), b = V.PATCHES.find((q) => q.kind === 'bed' && V.PROPS[q.of]?.rent); return [b.x, b.z]; }); await g.stand(at[0], at[1] + 3); await g.run(4); await g.stand(...at); await heard(g, /Rau của mình/);
});
check('thuyền, chõng: bấm giữa lúc nhảy thì chạm đất mới ngồi; bấm đi thì đứng dậy ở chỗ cũ', { life: {}, where: [6.3, 28.4] }, async (g) => {
  await g.page.keyboard.press('Space'); await g.run(0.2); await g.press('#act'); is(await g.page.evaluate(() => !!langta.s.seat), false, 'còn trên không mà đã ngồi'); await g.run(1.2); is(await g.page.evaluate(() => [langta.s.seat?.kind, Math.round(langta.s.seatY * 100)]), ['bed', 54], 'ngồi trên chõng');
  for (const [x, z] of [[6.3, 28.4], [37.6, -9]]) {
    if (x > 30) { await g.stand(x, z); await g.press('#act'); await g.run(1); is(await g.page.evaluate(() => langta.s.seat?.kind), 'boat', 'ngồi thuyền'); }
    const from = await g.page.evaluate(() => [langta.s.seat.from.x, langta.s.seat.from.z]); await g.page.keyboard.down('KeyS'); await g.run(0.05); await g.page.keyboard.up('KeyS'); await g.run(0.6); const y = await g.page.evaluate(YOU);
    is([await g.page.evaluate(() => !!langta.s.seat), y.swim, Math.hypot(y.x - from[0], y.z - from[1]) < 0.6], [false, false, true], 'đứng dậy ở chỗ cũ');
  }
});
check('chạy, nhảy: phím và nút trên điện thoại', { life: {}, where: [0, 30], touch: true, size: [390, 844] }, async (g) => {
  await g.page.keyboard.press('Space'); await g.run(0.25); let y = await g.page.evaluate(YOU); if (!(y.air > 0.5)) throw new Error(`phím cách: cao ${y.air}`); await g.run(1); is((await g.page.evaluate(YOU)).air, 0, 'xuống đất');
  await g.page.evaluate(() => document.querySelector('#jump-btn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await g.run(0.25); if (!((await g.page.evaluate(YOU)).air > 0.5)) throw new Error('nút Nhảy không nhảy'); await g.run(1);
  await g.page.keyboard.down('KeyW'); await g.run(0.8); const slow = (await g.page.evaluate(YOU)).speed; await g.press('#run-btn'); await g.run(0.6); const quick = (await g.page.evaluate(YOU)).speed; await g.page.keyboard.up('KeyW'); if (!(quick > slow * 1.3)) throw new Error(`đi ${slow}, chạy ${quick}`);
});
check('leo cây dừa, ở trên đó tới khi nhảy xuống', { life: {}, where: [46.0, 17.4] }, async (g) => {
  is(await g.text('#act'), 'Leo cây', 'nút'); await g.press('#act'); await g.run(6); const y = await g.page.evaluate(YOU); if (!(y.lift > 3)) throw new Error(`mới lên ${y.lift}`); is(await g.text('#act'), 'Tụt xuống', 'nút trên cây'); await g.page.keyboard.press('Space'); await g.run(2.5); is((await g.page.evaluate(YOU)).lift, 0, 'đã xuống');
});
check('đụng người thì họ nói, tới gần thì chào', { life: {}, where: [-53, 41] }, async (g) => {
  await g.page.evaluate(() => { langta.view.view.yaw = 0; }); await heard(g, /cháu|đó|chơi/i, 4); await g.run(3); await g.page.keyboard.down('KeyW'); await g.run(1.5); await g.page.keyboard.up('KeyW'); await heard(g, /cẩn thận|Từ từ/, 2);
});
for (const [game, size] of [['Ném còn', [1280, 720]], ['Ô ăn quan', [390, 844]], ['Cờ gánh', [844, 390]]]) check(`${game}: có người cổ vũ, đi một vòng quanh sân rồi về chỗ`, { size, touch: size[0] < 1000 }, async (g) => {
  await g.press('#menu-btn'); await g.press(`#game-cards button:has-text("${game}")`); await g.press('#modes button'); await g.press('#vs-bot'); await g.until(() => document.querySelector('#turn').innerText || document.querySelector('#howto button')?.offsetParent); if (await g.shown('#howto button')) await g.press('#howto button'); await g.run(1);
  const crowd = () => g.page.evaluate(() => { __step(1, 1); let c = null; __drawn.scene.traverse((o) => { if (o.name === 'crowd') c = o; }); return c?.children.filter((o) => o.visible).length || 0; }); if (await crowd() < 4) throw new Error(`mới có ${await crowd()} người cổ vũ`);
  if (game === 'Ném còn') { await g.press('#act-btn'); for (let i = 0; i < 20 && !(await g.shown('#play .stick')); i++) await g.run(0.2); } else { is(await g.shown('#play .stick'), false, 'cần đi lúc đang ngồi (đè lên bàn cờ)'); await g.press('#stroll-btn'); await g.run(0.2); } is(await g.shown('#play .stick'), true, 'cần đi'); const eye = () => g.page.evaluate(() => { __step(1, 1); return __drawn.camera.getWorldPosition(new __drawn.camera.position.constructor()).toArray(); }), was = await eye();
  await g.page.keyboard.down('KeyD'); await g.run(0.6); await g.page.keyboard.up('KeyD'); const now = await eye(); if (Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) < 0.5) throw new Error('góc nhìn không theo người đi'); await g.fits('#seat-btn'); await g.press('#seat-btn'); await g.run(0.3); is(await g.shown('#seat-btn'), false, 'đã về chỗ');
});
check('cưỡi trâu: xuống được ở bất cứ đâu', { life: {}, where: at('buffalo') }, async (g) => {
  await g.press('#act'); await g.stand(0, 30); is(await g.text('#act'), 'Xuống trâu', 'nút giữa đường'); await g.stand(...at('pile-0')); await g.press('#act'); is(await g.page.evaluate(() => langta.s.player.ride), false, 'còn cưỡi');
});
check('việc làng bấm được bằng phím', { life: { bag: { soi: 0 } }, where: at('pile-0') }, async (g) => {
  const pile = async (key) => { await g.page.keyboard.press(key); await g.run(0.1); return (await g.life()).bag.soi || 0; };
  is(await pile('Enter'), 5, 'phím Enter, sỏi'); await g.run(1); await g.stand(...at('pile-1')); is(await pile('KeyF'), 10, 'phím F, sỏi');
});
check('dòng gợi ý theo việc tiếp theo', { life: { xu: 10 } }, async (g) => {
  const hint = async () => { await g.run(1.2); return g.text('.vhud .hint'); };
  if (!/Tí Lém/.test(await hint())) throw new Error(await hint()); await g.page.evaluate(() => { langta.life.played = 1; }); if (!/thuê nhà/.test(await hint())) throw new Error(await hint());
  await g.page.evaluate(() => { langta.life.home = { kind: 'rent', at: 0, decor: {} }; }); if (!/chợ/.test(await hint())) throw new Error(await hint());
});
// ---------- bag, gifts, market ----------
check('quà tới đúng người ghi trên nút, đi xa thì túi đóng', { life: { bag: { 'banh-bo': 3 } } }, async (g) => {
  await g.beside(LEM); await g.press('#bag-btn'); is(await g.text('[data-gift]'), `Tặng ${LEM.name}`, 'nút'); await g.press('[data-gift]'); await g.press('[data-gift]'); is((await g.life()).friends, { [LEM.id]: 2 }, 'hai món cho cùng người');
  await g.beside(NAM); await g.run(0.1); is(await g.shown('#bag'), false, 'túi mở cạnh người trước'); await g.press('#bag-btn'); is(await g.text('[data-gift]'), `Tặng ${NAM.name}`, 'người mới');
});
check('mua, bán ở chợ', { life: { xu: 9, bag: { 'ca-ro': 1 } } }, async (g) => {
  await g.beside(SHOP); await g.press('#talk'); await g.run(1); await g.press('[data-sell="ca-ro"]'); await g.press('[data-buy="ban-ghe"]'); await g.press('[data-buy="ban-ghe"]');
  const l = await g.life(); is([l.xu, l.bag], [3, { 'ban-ghe': 1 }], 'xu và túi'); await g.press('#bag [data-close]'); is(await g.shown('#bag'), false, 'túi');
});
// ---------- a house, songs ----------
check('xây nhà: trả tiền, đợi thợ, vào nhà, bày đồ', { life: { xu: 100, bag: { 'ban-ghe': 1 } }, where: at('build') }, async (g) => {
  is(await g.text('#act'), 'Xây nhà (60 xu)', 'nút'); await g.press('#act'); await g.run(1.5); is([(await g.life()).xu, /^Thợ đang xây/.test(await g.text('#act'))], [40, true], 'xu, nút');
  await g.run(60); is(await g.text('#act'), 'Nhà của bạn', 'nút'); await g.stand(PLOT.x, PLOT.z); await g.run(1); is(await g.text('#act'), 'Trang trí nhà', 'nút trong nhà'); await g.press('#act'); await g.press('[data-put="ban-ghe"]'); is((await g.life()).home.decor, { giua: 'ban-ghe' }, 'đồ trong nhà'); await g.press('.jobbox [data-close]');
});
check('hát đối: một câu chỉ trả lời một lần', { life: {} }, async (g) => {
  await g.beside(NPCS.find((n) => n.singing)); for (let i = 0; i < 40 && await g.page.evaluate(() => document.querySelector('#talk').classList.contains('waiting')); i++) await g.run(1);
  await g.press('#talk'); const n = await g.page.locator('[data-pick]').count(), was = (await g.life()).xu;
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) await g.page.locator('[data-pick]').nth(i).click();
  const got = (await g.life()).xu - was; if (got !== 0 && got !== 3) throw new Error(`được ${got} xu`);
});
// ---------- a match ----------
check('thắng ném còn: thưởng đúng một lần', { life: {} }, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:has-text("Ném còn")'); await g.press('#modes button'); await g.press('#vs-bot');
  const match = async () => { // throws whenever the needle is over the ring
    await g.page.waitForSelector('#howto button'); await g.page.waitForTimeout(400); await g.press('#howto button');
    for (let i = 0; i < 300 && !(await g.shown('#result')); i++) await g.page.evaluate(() => { for (let k = 0; k < 30; k++) { __step(1, 0); if (Math.abs(parseFloat(document.querySelector('#power b').style.left) - 55) < 2) document.querySelector('#act-btn').click(); } });
  };
  await match(); for (let i = 0; i < 6 && !/bạn thắng/.test(await g.text('#result h3')); i++) { await g.page.evaluate(() => document.querySelector('#again').click()); await match(); } // the other one may hit every time too
  is(await g.text('#result h3'), 'Đội bạn thắng!', 'kết quả'); const xu = (await g.life()).xu; await g.run(2); const goal = (await g.life()).daily.kinds.includes('game') ? 5 : 0;
  is([xu, (await g.life()).xu], [15 + goal, 15 + goal], 'xu'); await g.press('#home-btn'); is(await g.screen(), 'village', 'màn');
});
for (const size of [[390, 844], [844, 390]]) check(`kéo co trên điện thoại ${size[0]}x${size[1]}: thấy đủ nút`, { size, saved: SECOND }, async (g) => {
  for (const kind of ['ghep', 'xep', 'nut']) {
    await g.page.evaluate(async (kind) => { const { TUG } = await import('/src/game/tug.js'); TUG.MINIS.splice(0, 9, kind); }, kind);
    await g.press('#menu-btn'); await g.press('#game-cards button:has-text("Kéo co")'); await g.press('#modes button'); await g.press('#vs-bot'); await g.page.waitForSelector('#howto .big'); await g.page.waitForTimeout(400); await g.press('#howto .big');
    await g.fits('.tug-row button'); for (let i = 0; i < 60 && !(await g.box('.tug-mini button')); i++) await g.run(0.5);
    await g.run(0.2); await g.fits('.tug-mini button'); await g.fits('.tug-row button'); await g.press('#quit'); await g.run(0.5);
  }
});
check('hết ván Caro: bảng kết quả không che bàn cờ', {}, async (g) => {
  for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
    await g.page.setViewportSize({ width: w, height: h }); await g.press('#menu-btn'); await g.press('#game-cards button'); await g.press('#modes button'); await g.page.locator('.seg button', { hasText: '2D' }).click({ timeout: 2000 }).catch(() => {}); await g.press('#vs-bot'); await g.run(1);
    const over = await g.page.evaluate(() => { const r = document.querySelector('#result'); r.innerHTML = '<h3>Đội bạn thắng!</h3><p>Bạn được thưởng 5 xu!</p><table><tr><td>An</td><td>1 điểm</td></tr><tr><td>Bé Na (máy)</td><td>0 điểm</td></tr></table><div class="row"><button class="big">Chơi lại</button><button>Về làng</button></div>'; r.hidden = false; const b = r.getBoundingClientRect(), s = Math.min(innerWidth, innerHeight - 80) * 0.94, x = (innerWidth - s) / 2, y = (innerHeight - s) / 2 + 30; r.hidden = true; return Math.max(0, Math.min(b.right, x + s) - Math.max(b.left, x)) * Math.max(0, Math.min(b.bottom, y + s) - Math.max(b.top, y)) / s / s; });
    if (over > 0.1) throw new Error(`${w}x${h}: che ${Math.round(over * 100)}% bàn`); await g.press('#quit'); await g.run(0.3);
  }
});
// ---------- settings ----------
check('gửi báo lỗi thì nói rõ ai cũng đọc được', {}, async (g) => { await g.press('#set-btn'); if (!/ai cũng đọc được/.test(await g.text('#settings'))) throw new Error('chưa nói'); });
check('xoá dữ liệu thì hỏi lại', { life: { xu: 77 } }, async (g) => {
  await g.press('#set-btn'); let asked = 0; g.page.on('dialog', (d) => { asked++; d.dismiss(); }); await g.page.click('[data-wipe]'); is([asked, (await g.life()).xu], [1, 77], 'hỏi, xu còn');
});
// ---------- small windows ----------
for (const size of [[390, 844], [320, 568], [844, 390], [667, 375], [568, 320], [1280, 600]]) check(`màn ${size[0]}x${size[1]}: thấy đủ trò và lời chào`, { size, touch: true }, async (g) => {
  await g.press('#menu-btn'); const n = await g.page.locator('#game-cards button').count(), all = await g.fits('#game-cards button'), cut = await g.page.evaluate(() => [...document.querySelectorAll('#game-cards button')].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
  is([n, cut], [6, []], 'số trò, trò bị cắt chữ'); await g.page.waitForFunction(() => [...document.querySelectorAll('#game-cards img')].every((i) => i.naturalWidth), null, { timeout: 5000 }); if (all[0] < 8 || all[2] > size[0] - 8) throw new Error(`thẻ sát mép: ${all}`);
  await g.page.evaluate(() => { document.querySelector('.intro-card').parentNode.classList.add('intro'); document.querySelectorAll('.screen').forEach((s) => { s.hidden = true; }); }); const t = await g.box('.tagline'); if (!t || t[0] < 12 || t[2] > size[0] - 12) throw new Error(`lời chào sát mép: ${t}`); await g.fits('.intro-card :is(.logo, button)');
});
for (const size of [[390, 844], [844, 390], [1280, 720]]) check(`múa quạt ${size[0]}x${size[1]}: thấy cả liền anh liền chị, chỉ một nút`, { life: {}, where: at('dance'), size, touch: size[0] < 1000 }, async (g) => {
  await g.page.evaluate(() => { langta.view.view.yaw = Math.PI; }); await g.run(1.5); await g.press('#act'); await g.run(2); await g.page.evaluate(() => __step(2, 2));
  const { all } = await bodies(g, NPCS.filter((n) => n.singing).map((n) => [n.move.x, n.move.z])), out = all.filter((b) => b[0] < 0 || b[1] < 0 || b[2] > size[0] || b[3] > size[1]);
  is([all.length, out], [2, []], 'liền anh liền chị, ai bị cắt'); is(await g.shown('#talk'), false, 'nút nói chuyện lúc đang múa');
  const tags = await g.page.evaluate(() => [...document.querySelectorAll('.tag')].filter((e) => !e.hidden).map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.top, r.right, r.bottom])); for (const [i, a] of tags.entries()) for (const b of tags.slice(i + 1)) if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) throw new Error('hai thẻ tên chạm nhau');
});
// ---------- where the games are played, and what may lie over them ----------
// Seen on the last picture drawn: everyone in the match (feet to hat), the còn ring, your hand on the board.
const seen = async (g) => (await g.until(() => { __step(1, 1); return !!globalThis.__drawn; }), g.page.evaluate(() => {
  __step(2, 2); const { scene, camera } = __drawn, match = camera.parent || scene, V = camera.position.constructor, px = (x, y, z) => { const p = new V(x, y, z).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const at = (o, up = 0) => { const p = o.getWorldPosition(new V()); return px(p.x, p.y + up, p.z); }, skinned = (o) => { let y = false; o.traverse((m) => { y ||= m.isSkinnedMesh; }); return y; }, big = []; let hand = null, ring = null;
  scene.traverse((o) => { if (o.name === 'big') big.push(o); if (o.fingers && !hand) hand = o; if (o.parent === match && o.geometry?.type === 'TorusGeometry' && o.geometry.parameters.radius < 1) ring = o; });
  const row = document.querySelector('#play .act-row').getBoundingClientRect(), tip = hand && hand.localToWorld(new V(0, 0, -0.75));
  return { village: big.length > 0, people: match.children.filter((o) => o.visible && o.name !== 'crowd' && skinned(o)).map((o) => [...at(o, 1.9), ...at(o)].map(Math.round)), ring: ring && at(ring, 0.6).map(Math.round), tip: tip && px(tip.x, tip.y, tip.z).map(Math.round),
    top: Math.round(document.querySelector('#play .hud').getBoundingClientRect().bottom), low: row.height && row.left < innerWidth / 2 ? Math.round(row.top) : innerHeight, wide: innerWidth, words: document.querySelector('#play').innerText };
}));
// The whole body of everyone the game has put on the green, as drawn: every joint and hat, however they lean, and those who turn the rope.
const bodies = (g, who = null) => g.page.evaluate((who) => {
  const { scene, camera } = __drawn, match = camera.parent || scene, V = camera.position.constructor, v = new V(), low = document.querySelector('#play .act-row').getBoundingClientRect(), W = innerWidth, H = innerHeight, right = low.left >= W / 2;
  return { free: [0, document.querySelector('#play .hud').getBoundingClientRect().bottom, right ? low.left : W, low.height && !right ? low.top : H].map(Math.round), all: match.children.filter((o) => o.visible && o.name !== 'crowd' && (!who || who.some(([x, z]) => Math.hypot(o.position.x - x, o.position.z - z) < 0.2))).flatMap((o) => {
    const b = [1e9, 1e9, -1e9, -1e9]; let skin = false; o.traverse((m) => { skin ||= m.isSkinnedMesh; });
    if (skin) o.traverseVisible((m) => { if (!m.isMesh || /Ring|Circle|Torus/.test(m.geometry.type)) return; for (let i = 0; i < m.geometry.attributes.position.count; i += 5) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).project(camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } });
    return skin ? [b.map(Math.round)] : []; }) };
}, who);
for (const [name, size] of [['cầm dọc', [390, 844]], ['cầm ngang', [844, 390]]]) for (const team of [1, 4]) check(`điện thoại ${name}, ${team} chọi ${team}: thấy trọn mọi người suốt ván`, { size, touch: true }, async (g) => {
  await g.press('#menu-btn'); const wrong = [];
  for (const game of ['Nhảy dây', 'Kéo co', 'Ném còn']) {
    await g.press(`#game-cards button:has-text("${game}")`); await g.press(`#modes button:nth-child(${team > 1 ? 2 : 1})`); if (team > 1) await g.press(`[data-name=teamSize] button:has-text("${team} vs")`); await g.press('#vs-bot'); await g.until(() => document.querySelector('#howto button')?.offsetParent); await g.press('#howto button'); await g.run(1);
    let worst = 0, small = 1e9, say = ''; for (let k = 0; k < 24 && !(await g.shown('#result')); k++) {
      await g.page.evaluate(() => __step(30, 1)); const { free: [l, t, r, b], all } = await bodies(g); if (all.length < 2 * team) throw new Error(`${game}: chỉ thấy ${all.length} người`);
      for (const q of all) { const out = Math.max(l - q[0], t - q[1], q[2] - r, q[3] - b); small = Math.min(small, q[3] - q[1]); if (out > worst) { worst = out; say = `${q} ngoài ${[l, t, r, b]}, giây ${k / 2}`; } }
    }
    if (process.env.V) console.log(`${game} ${size} ${team}: lòi ${worst}, người nhỏ nhất ${small}px`); if (worst > 4) wrong.push(`${game}: ${say}`); await g.press('#quit'); await g.press('#menu-btn');
  }
  if (wrong.length) throw new Error(wrong.join('; '));
});
for (const [name, size] of [['cầm dọc', [390, 844]], ['cầm ngang', [844, 390]]]) check(`điện thoại ${name}: chơi ở sân đình thật, thẻ không che người, không nhắc phím`, { size, touch: true }, async (g) => {
  await g.press('#menu-btn'); const wrong = [];
  for (const [game, mode] of [['Nhảy dây', 2], ['Kéo co', 2], ['Ném còn', 1], ['Ô ăn quan', 1], ['Cờ gánh', 1], ['Caro', 2]]) {
    await g.press(`#game-cards button:has-text("${game}")`); await g.press(`#modes button:nth-child(${mode})`); await g.press('#vs-bot'); await g.until(() => document.querySelector('#turn').innerText || document.querySelector('#howto button')?.offsetParent);
    const card = async () => g.page.evaluate(() => document.querySelector('#howto').innerText), how = await g.shown('#howto button') ? await card() : ''; if (how) await g.press('#howto button'); await g.run(1.2);
    let s, bad; const no = (what) => bad.push(`${game}: ${what}`);
    for (let k = 0; k < 4 && (!bad || bad.length); k++) { // what lies under the words and stays there: a new row of words is answered within a second
      if (k) await g.run(1); s = await seen(g); bad = [];
      if (game !== 'Caro' && !s.village) no('không ở trong làng'); if (/phím|Shift|\(F\)/.test(how + s.words)) no('nhắc tên phím');
      if (s.ring && s.ring[1] < s.top) no(`vòng còn ở ${s.ring[1]}, thẻ tới ${s.top}`);
      for (const [x, y, , feet] of s.people) if (x > 0 && x < s.wide && (y < s.top || feet > s.low)) no(`người từ ${y} tới ${feet}, chỗ trống từ ${s.top} tới ${s.low}`);
    }
    wrong.push(...bad); await g.press('#quit'); await g.press('#menu-btn');
  }
  if (wrong.length) throw new Error(wrong.join('; '));
});
// ---------- buttons a finger can hit, and see ----------
for (const size of [[390, 844], [320, 568], [844, 390], [667, 375], [1280, 600]]) check(`màn ${size[0]}x${size[1]}: nút nào cũng đủ cao và ôm hết chữ, nút chính luôn trong màn mà không phải cuộn, không che lời nói`, { saved: SECOND, life: { bag: { 'banh-bo': 1 } }, size, touch: true }, async (g) => {
  const wrong = [], look = async (where, ...main) => {
    await g.run(0.1); const { low, wide, out } = await g.page.evaluate((main) => {
      const seen = (e) => { const r = e.getBoundingClientRect(); if (!r.width) return null; const x = r.left + r.width / 2, hit = (y) => { const h = document.elementFromPoint(x, y); return h === e || e.contains(h); }; return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && hit(r.top + 6) && hit(r.bottom - 6); };
      return { low: [...document.querySelectorAll('button')].filter((b) => b.offsetWidth && !b.closest('.tug-mini') && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => `${b.textContent || b.className} ${b.offsetWidth}x${b.offsetHeight}`), wide: [...document.querySelectorAll('button')].filter((b) => { if (!b.offsetWidth || !b.textContent.trim()) return false; const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), e = b.getBoundingClientRect(); return t.left < e.left + 3 || t.right > e.right - 3 || t.top < e.top || t.bottom > e.bottom; }).map((b) => b.textContent), out: main.filter((q) => { const all = [...document.querySelectorAll(q)].filter((e) => e.offsetWidth); return !all.length || !all.every(seen); }) };
    }, main); if (low.length || wide.length || out.length) wrong.push(`${where}: nhỏ ${low.slice(0, 3)}, chữ tràn ra ngoài nút ${wide.slice(0, 5)}, không thấy ${out}`);
  };
  const tap = async (q) => { await g.page.locator(q).first().scrollIntoViewIfNeeded(); await g.press(q); }, aside = async (q) => { if (await g.shown('#more-btn')) await g.press('#more-btn'); await g.press(q); };
  await g.run(1.2); await look('làng', '.vhud .row > button', '#more-btn, #set-btn');
  await g.page.evaluate(() => { langta.say('me', 'Một câu nói dài hai dòng ở ngay trên đầu người chơi.'); langta.view.view.yaw = Math.PI; }); await g.run(0.2);
  const hid = await g.page.evaluate(() => { const b = [...document.querySelectorAll('.bubble')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect()), over = [...document.querySelectorAll('.vhud .row > *, .vhud .hint, #minimap')].map((e) => e.getBoundingClientRect()); return b.filter((r) => over.some((o) => r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top)).length; }); if (hid) wrong.push('lời nói nằm sau nút');
  if (await g.shown('#more-btn')) { await g.press('#more-btn'); await look('Thêm', '#side button'); await g.press('#less-btn'); }
  await g.press('#bag-btn'); await look('túi', '#bag [data-close]'); await g.press('#jobs-btn'); await look('việc làng', '.jobbox [data-close]'); await g.press('.jobbox [data-close]'); await aside('#set-btn'); await look('cài đặt', '#settings [data-close]'); await g.page.keyboard.press('Escape');
  await aside('#avatar-btn'); await look('nhân vật', '#creator .done'); await g.press('#creator .done');
  await g.press('#menu-btn'); await look('trò chơi', '#game-cards button'); const n = await g.page.locator('#game-cards button').count();
  for (let i = 0; i < n; i++) {
    await tap(`#game-cards button:nth-child(${i + 1})`); await look(`cách chơi ${i}`, '#modes button'); await g.press('#modes button:not(.ghost) >> nth=-1'); await look(`chọn ${i}`, '#vs-bot'); if (i < n - 1) { await g.press('#setup .back'); await g.press('#home .back'); await g.press('#menu-btn'); }
  }
  await g.press('#setup .back'); await g.press('#home .back'); await g.press('#menu-btn'); await tap('#game-cards button:has-text("Kéo co")'); await g.press('#modes button:not(.ghost) >> nth=-1'); await tap('[data-name="teamSize"] button:has-text("4")'); await g.press('#vs-bot');
  await g.until(() => !document.querySelector('#howto').hidden); await look('hướng dẫn', '#howto .big'); await g.press('#howto .big');
  for (let i = 0; i < 120 && !(await g.shown('#result')); i++) { if (await g.box('.tug-mini button')) await g.page.locator('.tug-mini button').first().click({ force: true }); await g.run(2); } // the card waits for a first touch await look('kết quả 4 chọi 4', '#again', '#home-btn');
  if (wrong.length) throw new Error(wrong.join(' | '));
});
check('chơi một mình một bên thì không hỏi ai hưởng điểm', {}, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:has-text("Caro")'); const got = [];
  for (const i of [1, 2, 3]) { await g.press(`#modes button:nth-child(${i})`); got.push(await g.shown('#pk-field')); await g.press('#setup .back'); } is(got, [false, false, true], 'đơn, đối kháng, đội');
});
check('bàn 3D: đầu ngón tay ở đúng chỗ đang trỏ', {}, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:has-text("Cờ gánh")'); await g.press('#modes button'); await g.press('#vs-bot'); await g.until(() => document.querySelector('#turn').innerText);
  for (const [x, y] of [[640, 400], [470, 330], [820, 560]]) { await g.page.mouse.move(x, y); await g.run(1); const { tip } = await seen(g), off = Math.hypot(tip[0] - x, tip[1] - y); if (off > 25) throw new Error(`trỏ ${x},${y} mà ngón tay ở ${tip}`); }
});
for (const [name, half, first, wrong] of [['Cờ gánh', 3.7, [-3, 3], [0, 0]], ['Ô ăn quan', 2.7, [0, 0.85], [-3.07, -0.85]]]) check(`${name}: lời nhắc không chạm mặt bàn, ở bốn cỡ màn`, { size: [390, 844], dpr: 0.5 }, async (g) => { // press in the wrong place, and turn the phone while the words are up
  await g.press('#menu-btn'); await g.press(`#game-cards button:has-text("${name}")`); await g.press('#modes button'); await g.press('#vs-bot'); await g.until(() => document.querySelector('#turn').innerText);
  const on = (...at) => g.page.evaluate((at) => { __step(1); const { scene, camera } = __drawn; let bed; scene.traverse((o) => { if (o.name === 'ban') bed = o.parent; }); return at.map(([x, z]) => { const v = camera.position.clone().set(x, 1, z).applyMatrix4(bed.matrixWorld).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); }, at), press = async (at) => { await g.run(1); await g.page.mouse.click(...(await on(at))[0]); await g.run(0.1); };
  const off = async (what) => { const [[, top], [, low]] = await on([0, -half], [0, half]), b = await g.fits('#told'), hud = await g.box('#play .hud'); if (!(b[1] >= low || b[3] <= top) || b[1] < hud[3]) throw new Error(`${what}: lời nhắc cao từ ${b[1]} tới ${b[3]}, mặt bàn từ ${top | 0} tới ${low | 0}, hàng chữ trên tới ${hud[3]}`); };
  await press(first);
  for (const s of [[390, 844], [844, 390], [1536, 864], [1920, 1080]]) { await g.resize(...s); await covers(g, '#view', s.join('x')); await press(wrong); await off(s.join('x')); }
  await press(wrong); await g.resize(844, 390); await covers(g, '#view', 'xoay'); await g.run(1); await off('xoay lúc lời nhắc đang hiện');
});
check('ô ăn quan: đã bốc sỏi mà bấm nữa thì vẫn đợi bạn chọn hướng', {}, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:has-text("Ô ăn quan")'); await g.press('#modes button'); await g.press('#vs-bot'); await g.until(() => document.querySelector('#turn').innerText); await g.run(1);
  for (let i = 0; i < 3; i++) { await g.page.mouse.click(640, 415); await g.run(0.3); } is(g.errors, [], 'lỗi trên trang');
});
check('ô ăn quan 3D: hàng mình hết sỏi thì bàn có 5 viên mới và chơi tiếp được', {}, async (g) => {
  await g.page.evaluate(async () => { const { RULES } = await import('/src/game/turn-game.js'), R = RULES['o-an-quan']; // one stone left on each side: both rows are empty after one move each
    R.initial = () => ({ c: [0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], big: { 0: 1, 6: 1 }, score: { 1: 20, 2: 20 } }); R.ai = () => ({ pit: 9, dir: -1 }); });
  await g.press('#menu-btn'); await g.press('#game-cards button:has-text("Ô ăn quan")'); await g.press('#modes button'); await g.press('#vs-bot'); await g.until(() => document.querySelector('#turn').innerText); await g.run(1);
  const to = (x, z) => g.page.evaluate(async ([x, z]) => { __step(1, 1); const { scene, camera } = __drawn, v = camera.position.clone().set(x + 12, 1, z - 14).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [x, z]), go = async (x, z) => { await g.page.mouse.move(...await to(x, z)); await g.run(0.4); };
  const sow = async () => { await go(-3.07, 0.85); await g.page.mouse.down(); await g.page.mouse.up(); await g.run(0.3); await g.page.keyboard.press('ArrowLeft'); await g.run(0.3); }, turn = () => g.text('#turn'); // the first square, then the arrow to the left
  await sow(); is(/bạn/.test(await turn()), false, 'đã đi nước đầu'); await g.run(6); is(/bạn/.test(await turn()), true, 'tới lượt mình'); await sow(); is(/bạn/.test(await turn()), false, 'đi được bằng sỏi mới');
});
// a second window of the same browser, open on the same page
async function second(g) {
  const b = await g.page.context().newPage(); await b.route('**/favicon.ico', (r) => r.fulfill({ status: 204 })); await b.addInitScript(ownClock); await b.addInitScript(() => Math.random()); await b.goto(g.page.url());
  for (let i = 0; !(await b.evaluate(() => { globalThis.__step?.(2, 0); return !!globalThis.langta && document.querySelector('#enter').disabled === false; })); i++) { if (i > 200) throw new Error('cửa sổ hai không mở được'); await b.waitForTimeout(100); }
  return b;
}
check('hai cửa sổ: cửa sổ vừa vào thì vẽ, cửa sổ kia nghỉ và chạy tiếp khi bấm, đang chơi gì còn nguyên', {}, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:first-child'); await g.press('#modes button'); await g.page.evaluate(() => { window.same = true; });
  const b = await second(g), draws = (p, on) => p.evaluate(async (on) => { await new Promise((r) => setTimeout(r, 60)); const was = globalThis.__drawn; globalThis.__drawn = null; __step(10, 10); const drew = !!globalThis.__drawn; globalThis.__drawn ||= was; return drew === on; }, on);
  is([await draws(g.page, false), await g.page.locator('.guard').innerText()], [true, 'Bạn đang chơi Làng Ta ở cửa sổ khác, nên cửa sổ này nghỉ cho nhẹ máy.\nChơi tiếp ở đây'], 'cửa sổ cũ');
  await g.page.click('.guard button'); is([await draws(g.page, true), await g.page.locator('.guard').count(), await b.locator('.guard').count()], [true, 0, 1], 'bấm vào cửa sổ cũ');
  is([await g.page.evaluate(() => window.same), await g.screen()], [true, 'setup'], 'cửa sổ kia chưa chơi gì thì không mở lại trang');
});
check('hai cửa sổ: chơi ở cửa sổ này rồi về cửa sổ kia thì xu và nhà còn nguyên', { life: { xu: 10 }, where: at('fish-river') }, async (g) => {
  const b = await second(g), kept = () => b.evaluate(() => { const l = JSON.parse(localStorage['langta.life']); return [l.xu, l.home?.kind]; });
  await b.evaluate(() => { langta.life.xu = 500; langta.life.home = { kind: 'rent', at: Date.now() / 1000, decor: {} }; langta.save(); }); is(await kept(), [500, 'rent'], 'cửa sổ hai đã lưu');
  await g.page.evaluate(() => langta.save()); is(await kept(), [500, 'rent'], 'cửa sổ đang nghỉ không ghi đè'); // whatever ends late there
  await g.page.click('.guard button'); await g.page.waitForLoadState(); await g.until(() => globalThis.langta && document.querySelector('#enter')?.disabled === false); is((await g.life()).xu, 500, 'xu ở cửa sổ một');
  await g.press('#enter'); await g.run(0.5); await g.press('#act'); await g.run(6); const [xu, home] = await kept(); is([xu >= 500, home], [true, 'rent'], 'câu xong một con cá');
  is([await b.locator('.guard').count(), await g.page.locator('.guard').count()], [1, 0], 'lượt chơi');
});
check('tắt nhạc thì lần sau vẫn tắt', { saved: { 'langta.music': '-1' } }, async (g) => { is(await g.text('#music-btn'), 'Nhạc: tắt', 'nút'); });
check('trình duyệt chặn lưu dữ liệu: vẫn chơi được', { before: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }) }, async (g) => {
  await g.press('#enter'); await g.press('#creator .done'); await g.run(1); is(await g.screen(), 'village', 'màn');
});
// ---------- the window ----------
// As Safari on an iPhone: innerWidth is what a zoom leaves in sight, and zooming back out tells nobody. `zoom(1.6)` is what two quick taps do there.
const zoomed = () => { let by = 1.6; for (const k of ['innerWidth', 'innerHeight']) { const { get } = Object.getOwnPropertyDescriptor(window, k); Object.defineProperty(window, k, { get: () => Math.floor(get.call(window) / by) }); } window.__zoom = (n) => { by = n; }; };
// The picture covers what it lies in, whole, with one pixel of ours for each one of the screen, and words over it know where it is.
async function covers(g, where, what) {
  let bad; for (let i = 0; i < 3 && (!bad || bad.length); i++) { bad = await g.page.evaluate(async (where) => {
    await new Promise((seen) => { const o = new ResizeObserver(() => { o.disconnect(); seen(); }); o.observe(document.querySelector(where)); }); __step(2); const box = document.querySelector(where).getBoundingClientRect(), c = document.querySelector(`${where} canvas`), r = c.getBoundingClientRect(), page = document.documentElement, off = [];
    if (box.width < page.clientWidth || box.height < page.clientHeight) off.push(`khung ${box.width}x${box.height} trong trang ${page.clientWidth}x${page.clientHeight}`);
    if (r.left > box.left || r.top > box.top || r.right < box.right - 0.05 || r.bottom < box.bottom - 0.05 || r.right > box.right + 1 || r.bottom > box.bottom + 1) off.push(`hình ${r.width}x${r.height} trong khung ${box.width}x${box.height}`);
    if (Math.abs(c.width - box.width * devicePixelRatio) > 1 || Math.abs(c.height - box.height * devicePixelRatio) > 1) off.push(`vẽ ${c.width}x${c.height} điểm cho ${box.width * devicePixelRatio}x${box.height * devicePixelRatio}`);
    if (where === '#village-view') { const { x, z } = langta.s.player, p = langta.view.screenPos(x, 1, z), v = __drawn.camera.position.clone().set(x, 1, z).project(__drawn.camera); if (Math.hypot(p.x - (v.x + 1) / 2 * box.width, p.y - (1 - v.y) / 2 * box.height) > 2) off.push(`chữ trên đầu lệch tới ${p.x | 0},${p.y | 0}`); }
    return off;
  }, where); } // the browser tells of a new size when it next draws, late on a busy machine; the game asked first, so once we are told it has been
  if (bad.length) throw new Error(`${what}: ${bad.join('; ')}`);
}
for (const [size, dpr] of [[[430, 775], 2], [[1536, 864], 1.25]]) check(`hình phủ kín màn ${size.join('x')}: mở lúc đang phóng to, thu lại, xoay${dpr === 2 ? ", trong các trò" : ""}`, { opening: zoomed, size, dpr, touch: true, saved: { 'langta.guard': '{"level":3}', ...SECOND } }, async (g) => {
  const turn = async (...s) => { await g.page.setViewportSize({ width: s[0], height: s[1] }); }, [w, h] = size;
  await g.page.evaluate(() => { langtaGuard.hold = true; __zoom(1); }); await covers(g, '#village-view', 'mở làng');
  await g.page.evaluate(() => { __zoom(1.6); dispatchEvent(new Event('resize')); __zoom(1); }); await covers(g, '#village-view', 'phóng rồi thu');
  await turn(h, w); await covers(g, '#village-view', 'xoay ngang'); await turn(320, 568); await covers(g, '#village-view', 'màn nhỏ'); await turn(w, h); await covers(g, '#village-view', 'xoay lại');
  if (dpr === 2) for (const [name, mode] of [['Caro', 1], ['Caro', 3], ['Ô ăn quan', 1], ['Kéo co', 1]]) { // each kind of view once
    await g.page.evaluate(() => __zoom(1.6)); await g.press('#menu-btn'); await g.press(`#game-cards button:has-text("${name}")`); await g.press(`#modes button:nth-child(${mode})`); await g.press('#vs-bot'); await g.page.waitForSelector('#view canvas', { state: 'attached' });
    await g.page.evaluate(() => __zoom(1)); await covers(g, '#view', `${name} ${mode}`); await turn(h, w); await covers(g, '#view', `${name} ${mode}, xoay ngang`); is(g.errors, [], `${name} ${mode}, xoay ngang`);
    await g.press('#quit'); await covers(g, '#village-view', `về làng từ ${name} ${mode}`); await turn(w, h);
  }
});
check('điện thoại: chạm vào ô chữ hay chạm nhanh hai cái thì trang không tự phóng to', { size: [430, 775], touch: true }, async (g) => {
  await g.press('#more-btn'); await g.press('#set-btn'); // Safari zooms in on a box whose letters are under 16 pixels
  is(await g.page.evaluate(() => [...document.querySelectorAll('input:not([type=range]), select, textarea')].map((e) => [e.name || e.tagName, parseFloat(getComputedStyle(e).fontSize)]).filter((x) => x[1] < 16)), [], 'ô chữ nhỏ');
  is(await g.page.evaluate(() => getComputedStyle(document.documentElement).touchAction), 'manipulation', 'chạm hai cái');
});
// ---------- the net ----------
check('chưa có máy chủ thì không mời chơi mạng', {}, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:nth-child(2)'); is((await g.page.locator('#modes').textContent()).includes('PK 1-1'), false, 'có mời PK'); await g.press('#modes button'); is(await g.shown('#online'), false, 'ô máy chủ');
});
check('phòng sai mã, sai địa chỉ: báo bằng tiếng Việt', { query: '&server=SERVER' }, async (g) => {
  await g.press('#menu-btn'); await g.press('#game-cards button:nth-child(2)'); await g.press('#modes button:nth-child(2)'); await g.run(4);
  await g.page.fill('[name=room]', 'ZZZZZ'); await g.press('#join-room'); await g.told(/phòng này/i);
  await g.run(4); await g.page.fill('[name=server]', 'may-chu'); await g.press('#create-room'); await g.told(/máy chủ/i);
});

const server = startServer({ port: 0 }); await server.ready;
let bad = 0;
const one = async ([name, how, f]) => {
  let g; try { g = await play({ ...how, query: how.query?.replace('SERVER', `ws://localhost:${server.port()}`) }); await f(g); is(g.outside, [], 'gọi ra ngoài'); is(g.errors.filter((e) => !(how.query && /^WebSocket/.test(e))), [], 'lỗi trong trang'); console.log('ok  ', name); }
  catch (e) { bad++; console.log('HỎNG', name, '·', process.env.V ? e.message : e.message.split('\n')[0]); } finally { await g?.close(); }
};
const [part, of] = (process.env.PART || '0/1').split('/').map(Number), queue = checks.filter((_, i) => i % of === part), n = queue.length; await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
console.log(`${n} việc, ${bad} hỏng`); await browser.close(); site.close(); await server.close(); process.exit(bad ? 1 : 0);
