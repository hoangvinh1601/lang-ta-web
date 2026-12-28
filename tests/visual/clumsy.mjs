// Plays the games as somebody new does: taps instead of drags, lets go half a square off, outside the board, too early, too often.
// Two rules for every press in it: either something happens on the board, or a line says why not. A match must come to its end.
//   CHROMIUM=... [SIZE=390x844] node tests/visual/clumsy.mjs <out dir> [co-ganh o-an-quan ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { serve, launch, open } from './browser.mjs';
const [out = 'clumsy', ...only] = process.argv.slice(2), site = await serve(), browser = await launch(), wrong = []; mkdirSync(out, { recursive: true });
const [WIDE, HIGH] = (process.env.SIZE || '960x540').split('x').map(Number); // SIZE=390x844: a phone held upright. A large screen has one point for every two each way: the same page, drawn in time
const CARD = { caro: 1, 'o-an-quan': 2, 'co-ganh': 3, 'nhay-day': 4, 'keo-co': 5, 'nem-con': 6 };

export async function match(game, mode = 1, saved = {}) {
  const { page, errors, close } = await open(browser, 'about:blank', { width: WIDE, height: HIGH, dpr: WIDE > 1300 ? 0.5 : 1, touch: WIDE < 900, saved: { 'langta.avatar': '{"name":"An"}', 'langta.guard': '{"level":1}', ...saved } });
  await page.route('**/src/net/session.js', async (r) => r.fulfill({ contentType: 'text/javascript', body: (await readFile(new URL('../../src/net/session.js', import.meta.url), 'utf8')).replace('state: () => snapshot(g)', 'state: (globalThis.__g = g, globalThis.__state = () => snapshot(g))') })); // so the test can lay out a board, and see how the match stands
  await page.addInitScript(() => addEventListener('pointermove', (e) => { globalThis.__finger = e.clientX; }, true)); await page.goto(site.url);
  const step = (n) => page.evaluate((n) => __step(n), n), text = (q) => page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility()).map((e) => e.textContent.trim()).join(' | '), q);
  for (let i = 0; !(await page.evaluate(() => { globalThis.langtaGuard && (langtaGuard.hold = true); __step(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 600) throw new Error('không mở được'); await page.waitForTimeout(100); }
  await page.click('#enter'); await step(30); await page.click('#menu-btn'); await page.click(`#game-cards button:nth-child(${CARD[game]})`); await page.click(`#modes button:nth-child(${mode})`); await step(5);
  await page.click('#vs-bot'); await page.waitForLoadState('networkidle'); await step(20); await page.waitForTimeout(400); await step(100);
  const TOUCH = WIDE < 900, cdp = TOUCH && await page.context().newCDPSession(page), finger = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] }); // a phone is played with a finger, which is gone from the glass between two presses
  const M = { page, step, text, close, errors, down: async (p) => { if (TOUCH) return finger('touchStart', p); await page.mouse.move(...p); await step(1); await page.mouse.down(); }, move: async (p) => { if (!TOUCH) return page.mouse.move(...p); await finger('touchMove', p); await page.waitForFunction((x) => Math.abs(globalThis.__finger - x) < 1, p[0], { polling: 10, timeout: 3000 }); }, up: () => (TOUCH ? finger('touchEnd') : page.mouse.up()),
    // What you see: the pieces and the yellow spots as they are drawn, and where that is on the screen (id, middle x y, foot, half its width)
    see: () => page.evaluate(() => { const { scene, camera } = __drawn, out = [], HUE = { ConeGeometry: 'mine', SphereGeometry: 'theirs' }; let table; scene.traverse((o) => { if (o.name === 'ban') table = o.parent; }); const v = table.position.clone(), on = () => { v.project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
      const look = (what, o) => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; o.updateWorldMatrix(true, true); o.traverse((m) => { const p = m.geometry?.attributes.position; for (let i = 0; i < (p?.count || 0); i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const [x, y] = on(); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } }); v.setFromMatrixPosition(o.matrixWorld); out.push({ what, id: o.uuid, x: (l + r) / 2, y: (t + b) / 2, foot: on(), half: (r - l) / 2, tall: b - t }); };
      for (const o of table.children) if (o.visible) { const kid = HUE[o.children[0]?.geometry?.type]; if (kid && o.scale.x === 1.25) look(kid, o); else if (o.geometry?.type === 'RingGeometry' && o.material.color.getHex() === 0xffb300) look('spot', o); } return out; }), shot: async (n) => { for (let k = 0; k < 3; k++) try { return writeFileSync(`${out}/${game}-${n}.png`, await page.screenshot({ animations: 'disabled', timeout: 10000 })); } catch (e) { if (k === 2) console.log(`không chụp được ${game}-${n}:`, e.message.split('\n')[0]); } },
    // where a point of the board lies on the screen; the board is the wide flat box on the table
    spot: (x, z) => page.evaluate(([x, z]) => { const { scene, camera } = __drawn; let b; scene.traverse((o) => { if (o.name === 'ban') b = o.parent; }); b.updateWorldMatrix(true, false); const v = b.position.clone().set(x, 1.05, z).applyMatrix4(b.matrixWorld).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [x, z]),
    tap: async (p, wait = 6) => { await M.down(p); await step(2); await M.up(); await step(wait); },
    drag: async (a, b) => { await M.down(a); await step(3); await M.move([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); await step(3); await M.move(b); await step(8); await M.up(); await step(6); },
  };
  return M;
}
const say = (ok, what, more = '') => { console.log(ok ? 'ĐẠT ' : 'HỎNG', what, more); if (!ok) wrong.push(what); };
const close = async (m) => { for (const e of m.errors.filter((e) => !/localStorage/.test(e))) say(false, `lỗi khi chạy: ${e}`); await m.close(); };
const mine = (m, most = 1800) => m.page.evaluate((most) => { for (let i = 0; i < most; i += 6) { if (/\(bạn\)/.test(document.querySelector('#turn').textContent) || !document.querySelector('#result').hidden) { __step(1); return true; } __step(6, 0); } return false; }, most); // on until it is your turn, or over
// in the page: Space on every beat, a little late, until the match stops for something or `most` frames are over
const beatFor = async ([late, most]) => { let b = -1, s; for (let i = 0; i < most; i += 2) { s = __state(); const w = document.querySelector('.tug-feed:not([hidden])')?.textContent || '', l = globalThis.__soon ||= []; if (/^Mini game sau/.test(w) && l.at(-1) !== w) l.push(w); if (s.over || s.s.pause > 0) break; const now = Math.round(s.s.beat - late); if (now !== b && s.s.beat - late >= now) { b = now; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); } __step(2, 0); } __step(1); return s; };
async function mini(kind) { // one card, opened in the second match, played by the way it shows
  const q = await match('keo-co', 1, { 'langta.keo-co': '1' }); await q.page.click('#howto .big', { force: true }); await q.page.evaluate(async (kind) => { const T = await import('/src/game/tug.js'); T.TUG.MINIS.splice(0, 9, kind); }, kind);
  for (let i = 0; i < 90 && !(await q.page.locator('.tug-mini').isVisible()); i++) await q.page.evaluate(() => __step(60, 0)); await q.step(5); const hand = () => q.page.locator('.tug-hand').isVisible(); say(await hand(), `${kind}: có bàn tay làm mẫu`); await q.shot(`8-${kind}-lam-mau`); await q.step(45); await q.shot(`8-${kind}-lam-mau-2`); const note = () => q.text('.tug-mini .note'), hints = () => q.page.locator('.tug-mini .hint');
  if (kind === 'ghep') { await q.page.click('.m3 button:nth-child(1)', { force: true }); await q.page.click('.m3 button:nth-child(25)', { force: true }); say(/cạnh nhau/.test(await note()), 'Ghép ba: hai món xa nhau thì có lời', await note()); await q.step(250); say(await hints().count() === 2 && await hand(), 'Ghép ba: đứng yên 3 giây thì bàn tay chỉ lại'); await q.shot('8-ghep-nhac-lai'); const h = await hints().elementHandles(); await h[0].click({ force: true }); await q.page.waitForTimeout(100); const two = await hints().elementHandles(); await two[1]?.click({ force: true }).catch(() => {}); if (!/Xong/.test(await note())) { await q.step(250); const g = await hints().evaluateAll((l) => l.map((e) => [e.dataset.x, e.dataset.y])); for (const [x, y] of g) await q.page.click(`.m3 [data-x="${x}"][data-y="${y}"]`, { force: true }); } }
  if (kind === 'xep') { await q.page.click('.mb button:not(.full)', { force: true }); say(/mảnh/.test(await note()), 'Xếp gạch: bấm ô khi chưa chọn mảnh thì có lời', await note()); await q.page.locator('.pieces .hint').click({ force: true }); await q.step(250); await q.page.locator('.mb .full').first().click({ force: true }); say(/không vừa/.test(await note()), 'Xếp gạch: chỗ không vừa thì có lời', await note()); await q.step(250); await q.shot('9-xep-cam-manh'); await q.page.locator('.mb .hint').last().click({ force: true }); }
  if (kind === 'nut') { await q.page.evaluate(() => { document.querySelector('.knot-tap').click(); }); await q.shot('9-nut'); for (let i = 0; i < 400 && !/Xong|Hết/.test(await note()); i++) { const go = await q.page.evaluate(() => { const [i, b] = document.querySelector('.knot').children, x = parseFloat(b.style.left), a = parseFloat(i.style.left); return x > a + 3 && x < a + parseFloat(i.style.width) - 3; }); if (go) await q.page.keyboard.press(' '); await q.step(2); } }
  say(/Xong/.test(await note()), `${kind}: làm theo mẫu là xong`, await note()); await q.shot(`9-${kind}-xong`); await q.step(200); say(!(await q.page.locator('.tug-mini').isVisible()) && (/Kéo!/.test(await q.text('#act-btn')) || !!(await q.text('#result'))), `${kind}: xong thì kéo tiếp`); if (!(await q.text('#result'))) { say(/thêm sức/i.test(await q.text('.tug-pop')), `${kind}: xong thì thấy đang được thêm sức`, await q.text('.tug-pop')); await q.shot(`9-${kind}-them-suc`); } await close(q);
}
// The thumb goes on pressing where the one big button was, for five seconds after the match is over: the card stays, and none of its buttons lies there.
const button = (m) => m.page.evaluate(() => { const b = document.querySelector('#act-btn').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
async function onward(m, name, [l, t, r, b]) {
  const under = await m.page.evaluate(([l, t, r, b]) => [...document.querySelectorAll('#result button')].filter((e) => { const q = e.getBoundingClientRect(); return q.left < r && q.right > l && q.top < b && q.bottom > t; }).map((e) => e.textContent), [l, t, r, b]); say(!under.length, `${name}: nút của bảng kết quả không nằm chỗ nút đang bấm`, under.join());
  for (let i = 0; i < 8; i++) { await m.tap([(l + r) / 2, (t + b) / 2], 24); await m.page.keyboard.press(' '); await m.step(6); } say(!!(await m.text('#result')), `${name}: bấm tiếp 5 giây sau khi hết ván, bảng vẫn còn`);
}
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Cờ gánh with your eyes only: take the hat you see, bring it over the yellow spot you see, let go; on every row, as people hold it.
async function byEye(m) {
  // rows from the far side, where they lie closest together; the first is the board a player sent a picture of
  const BOARDS = [['0021120211111000111011010', 11, 6], ['0200000100000000000000001', 7, 2], ['2000000000001000000000001', 12, 7], ['2000000000000000010000001', 17, 12], ['2000000000001000000000001', 12, 17], ['2000000000000000100000001', 16, 21]];
  const WAYS = { 'tâm nón lên chấm': (h, p, s) => [p[0] + s.x - h.x, p[1] + s.y - h.y], 'chân nón lên chấm': (h, p, s) => [p[0] + s.x - h.foot[0], p[1] + s.y - h.foot[1]], 'con trỏ lên chấm': (h, p, s) => [s.x, s.y], 'bấm rồi bấm': null }; let far = 0, bad = 0;
  for (const [cells, from, to] of BOARDS) for (const [way, next] of Object.entries(WAYS)) {
    if (!(await mine(m)) || await m.text('#result')) return say(false, 'Cờ gánh bằng mắt: ván hết sớm'); await m.page.evaluate((c) => { __g.s.b = [...c].map(Number); __g.s.moves = 0; }, cells); await m.step(40);
    const row = `hàng ${Math.floor(to / 5) + 1}, ${way}`, on = async (i) => m.spot((i % 5 - 2) * 1.5, (Math.floor(i / 5) - 2) * 1.5), near = (l, q) => l.sort((a, b) => gap(a.foot, q) - gap(b.foot, q))[0];
    const a = near((await m.see()).filter((o) => o.what === 'mine'), await on(from)); let p = [a.x, a.y], off = 0; await m.down(p); await m.step(3); if (!next) { await m.up(); await m.step(3); }
    const spots = (await m.see()).filter((o) => o.what === 'spot'); if (!spots.length) { say(false, `${row}: bấm giữa nón mà không cầm được`, await m.text('#carry.told')); bad++; await m.up(); continue; } const s = near(spots, await on(to));
    if (next) { // first out beside the board, where nothing draws it: there it is right under the pointer; then bring it, looking, until it lies on the spot to the eye
      const seen = async () => (await m.see()).find((o) => o.id === a.id); p = await m.spot(4.4, 0.4); await m.move(p); await m.step(20); let h = await seen(); off = Math.round(gap(p, [h.x, h.y])); far = Math.max(far, off);
      for (let k = 0; k < 9; k++) { const q = next(h, p, s); if (gap(q, p) < s.half * 0.3) break; p = q; await m.move(p); await m.step(12); h = await seen(); } } else { p = [s.x, s.y]; await m.down(p); await m.step(3); }
    if (way === 'tâm nón lên chấm') await m.shot(`mat-${from}-${to}`); await m.up(); await m.step(2); const words = await m.text('#carry.told'); await m.step(8);
    const down = await m.page.evaluate(([f, t]) => __g.s.moves > 0 || (__g.last?.move.from === f && __g.last?.move.to === t), [from, to]), at = (await m.see()).filter((o) => o.what === 'mine').some((o) => gap(o.foot, s.foot) < 6);
    console.log(`  ${row}: nón cách con trỏ ${off} điểm ảnh`, down && at ? 'đặt được' : `KHÔNG ĐẶT ĐƯỢC: ${words}`); if (!(down && at)) { bad++; await m.tap([a.x, a.y]); await m.step(10); if ((await m.see()).some((o) => o.what === 'spot')) { const [t] = (await m.see()).filter((o) => o.what === 'spot'); await m.tap([t.x, t.y]); } }
  }
  say(!bad, 'Cờ gánh: đưa quân tới chấm vàng như mắt thấy thì đặt được, cả năm hàng', `${bad} lần hỏng`); say(far <= 12, 'Cờ gánh: quân đang cầm nằm ngay chỗ bấm', `lệch nhất ${far} điểm ảnh`);
}
const PLAY = {
  async 'co-ganh-mat'() { const m = await match('co-ganh'); await mine(m); await m.step(20); await byEye(m); await close(m); },
  'mini-ghep': () => mini('ghep'), 'mini-xep': () => mini('xep'), 'mini-nut': () => mini('nut'),
  async 'co-ganh'() {
    const m = await match('co-ganh'), at = (i, dx = 0, dz = 0) => m.spot((i % 5 - 2) * 1.5 + dx, (Math.floor(i / 5) - 2) * 1.5 + dz), told = () => m.text('#carry.told'), hold = () => m.text('#carry'); await mine(m); await m.shot('1-bat-dau');
    await m.tap(await at(7)); say(/quân của bạn/.test(await told()), 'Cờ gánh: bấm ô trống khi chưa cầm quân thì có lời', await told());
    await m.tap(await at(2)); say(/đội kia/.test(await told()), 'Cờ gánh: bấm quân đội kia thì có lời', await told());
    await m.tap(await at(20)); await m.step(20); await m.shot('2-cam-goc');
    await m.tap(await at(22)); say(/chấm vàng/.test(await hold()), 'Cờ gánh: bấm một cái là cầm quân', await hold()); await m.step(20); await m.shot('2-cam-quan');
    // every wrong point round the yellow ones, pressed right in its middle: words, and no move
    for (const [i, why] of [[21, null], [11, /một bước/], [12, /một bước/], [7, /một bước/], [2, /quân rồi/]]) if (why) { await m.tap(await at(i)); say(why.test(await told()) && /\(bạn\)/.test(await m.text('#turn')), `Cờ gánh: bấm điểm sai ${i} không đi nhầm`, await told()); }
    await m.shot('3-bam-sai');
    await m.tap(await at(17, 0.6, 0.3), 3); say(!/\(bạn\)/.test(await m.text('#turn')), 'Cờ gánh: bấm lệch gần nửa ô vẫn đặt được'); await m.shot('4-da-dat');
    await mine(m); await m.step(30); let ends = 0, n = 0;
    // to the end, by turns: press and press, carry, let go outside and then press, wait five seconds with it in the hand
    while (!(await m.text('#result')) && n < 45) {
      if (!(await mine(m)) || await m.text('#result')) break;
      const mv = await m.page.evaluate(async () => { const G = await import('/src/games/co-ganh.js'), s = window.__state(); const l = G.legal(s.s, 1); return G.aiMove(s.s, 1, 1, Math.random) || l[0]; }); if (!mv) break;
      const a = await at(mv.from), b = await at(mv.to, [0.5, -0.4, 0][n % 3], [0, 0.4, -0.5][n % 3]);
      if (n % 4 === 1) await m.drag(a, b); else if (n % 4 === 2) { await m.drag(a, [5, 300]); await m.tap(b); } else if (n % 4 === 3) { await m.tap(a); await m.step(300); await m.tap(b); } else { await m.tap(a); await m.tap(b); }
      if (await m.page.evaluate(() => window.__state().s.moves) === ends) { say(false, `Cờ gánh: lượt ${n} (${['bấm bấm', 'kéo', 'thả ra ngoài rồi bấm', 'bấm chậm'][n % 4]}) không đi được`, JSON.stringify(mv) + await told()); break; }
      ends = await m.page.evaluate(() => window.__state().s.moves); if (/Gánh|Vây/.test(await told()) || n === 12) await m.shot('5-giua-van'); n++; await m.step(60);
    }
    say(n === 45 || !!(await m.text('#result')), `Cờ gánh: tay vụng chơi hết ván hoặc 45 lượt liền, ${n} lượt`); await m.shot('6-het-van'); await close(m);
  },
  async 'o-an-quan'() {
    const m = await match('o-an-quan'), pit = (i) => (i === 0 ? [-4.9, 0] : i === 6 ? [4.9, 0] : i < 6 ? [-4.6 + i * 1.53, 0.85] : [4.6 - (i - 6) * 1.53, -0.85]), at = (i) => m.spot(...pit(i)), told = () => m.text('#carry.told'), arrow = (i, right) => m.spot(-4.6 + i * 1.53 + (right ? 0.85 : -0.85), 2.22);
    await mine(m); await m.shot('1-bat-dau');
    await m.tap(await at(9)); say(/đội kia/.test(await told()), 'Ô ăn quan: bấm hàng đội kia thì có lời', await told());
    await m.tap(await at(6)); say(/quan/.test(await told()), 'Ô ăn quan: bấm ô quan thì có lời', await told());
    await m.tap(await at(2)); await m.tap(await at(3)); say(/mũi tên/.test(await m.text('#carry')) && /\(bạn\)/.test(await m.text('#turn')), 'Ô ăn quan: bấm ô bên cạnh là đổi ô, không rải nhầm', await m.text('#carry')); await m.step(20); await m.shot('2-chon-chieu');
    let n = 0, longest = 0, seen = new Set();
    while (!(await m.text('#result')) && n < 60) {
      if (!(await mine(m, 4000)) || await m.text('#result')) break;
      const mv = await m.page.evaluate(async () => { const O = await import('/src/games/o-an-quan.js'), s = window.__state(), l = O.legal(s.s, 1); return l[Math.floor(Math.random() * l.length)]; }); if (!mv) { await m.step(60); if (++n > 58) break; continue; }
      if (n || mv.pit !== 3) { if (!/mũi tên/.test(await m.text('#carry'))) await m.tap(await at(mv.pit)); else if (mv.pit !== 3) await m.tap(await at(mv.pit)); }
      if (n % 3 === 2) { await m.page.keyboard.press(mv.dir > 0 ? 'ArrowRight' : 'ArrowLeft'); await m.step(3); } else await m.tap(await arrow(mv.pit, mv.dir > 0), 3);
      let took = 0; for (let i = 0; i < 200; i++) { const w = await m.text('#carry'); seen.add(w.replace(/\d+/g, '#')); if (n === 0 && i === 6) await m.shot('3-dang-rai'); if (/ăn ô sau/.test(w) && !seen.has('anh')) { seen.add('anh'); await m.shot('4-an'); } if (!/^(Bạn|Đội kia): /.test(w)) break; await m.step(10); took += 10 / 60; }
      longest = Math.max(longest, took); if (n === 1) await m.shot('5-toi-luot-ban'); n++;
    }
    console.log([...seen].join('\n  ')); console.log('lượt rải dài nhất (cả hai đội)', longest.toFixed(1), 'giây'); say(!!(await m.text('#result')), `Ô ăn quan: chơi hết ván, ${n} lượt`); await m.shot('6-het-van'); await close(m);
  },
  async caro() {
    const m = await match('caro', 3), press = async () => { await m.page.click('#drop'); await m.step(3); return m.text('.toast'); };
    let w = await press(); say(/Tay chưa cầm|Bước vào/.test(w), 'Sân Caro: bấm Đặt quân khi chưa đặt được thì có lời', w); await m.shot('1-chua-cam'); await close(m);
  },
  async 'caro-giay'() {
    const m = await match('caro'), sq = (r, c) => m.page.evaluate(([r, c]) => { const e = document.querySelector('#view canvas'), w = e.clientWidth, h = e.clientHeight, size = Math.min(w, h - 80) * 0.94, n = __g.match.n; return [(w - size) / 2 + (c + 0.5) * size / n, (h - size) / 2 + 30 + (r + 0.5) * size / n]; }, [r, c]), board = () => m.page.evaluate(() => __g.match.board.filter(Boolean).length);
    say(/5 quân thẳng hàng/.test(await m.text('#carry')), 'Caro giấy: có dòng nói làm sao thì thắng', await m.text('#carry')); await m.tap(await sq(7, 7)); for (let i = 0; i < 30 && await board() < 2; i++) await m.step(10); const n = await board();
    await m.tap(await sq(7, 7)); say(/có quân rồi/.test(await m.text('#carry.told')) && await board() === n, 'Caro giấy: bấm ô đã có quân thì có lời, không mất lượt', await m.text('#carry.told')); await m.shot('1-o-co-quan'); await close(m);
  },
  async 'nhay-day'() {
    const lit = '#act-btn.now', m = await match('nhay-day'); await m.page.click('#howto .big'); await m.step(110); say(!(await m.text('.toast')), 'Nhảy dây: vòng dây đầu chỉ để nhìn');
    let n = 0; for (let i = 0; i < 900 && n < 4 && !(await m.text('#result')); i++) { await m.step(2); if (await m.page.locator(lit).count()) { if (!n) await m.shot('1-nut-sang'); await m.page.keyboard.press(' '); n++; await m.step(45); } }
    say(n === 4 && !/loại/.test(await m.text('#turn')), 'Nhảy dây: bấm ngay khi nút vừa sáng thì qua dây', await m.text('#turn'));
    let w = ''; for (let i = 0; i < 20 && !w; i++) { await m.step(15); w = await m.text('.toast'); } say(/Vấp dây/.test(w), 'Nhảy dây: vấp dây thì biết vì sao', w); await m.shot('2-vap'); const at = await button(m); for (let i = 0; i < 60 && !(await m.text('#result')); i++) await m.step(30); await onward(m, 'Nhảy dây', at); await close(m);
  },
  async 'nem-con'() {
    const m = await match('nem-con'); await m.page.click('#howto .big'); await m.step(30); const at = await button(m); const words = new Set();
    for (let i = 0; i < 120 && !(await m.text('#result')); i++) { if (await m.page.locator('#act-btn:not([disabled])').count()) await m.page.click('#act-btn', { force: true }).catch(() => {}); for (let k = 0; k < 4; k++) { await m.step(20); words.add(await m.text('.toast')); } }
    console.log([...words].join(' | ')); say([...words].some((t) => /Trúng rồi|quá/.test(t)), 'Ném còn: ném xong biết trúng, mạnh hay nhẹ'); say(!!(await m.text('#result')), 'Ném còn: bấm bừa vẫn chơi hết ván'); await onward(m, 'Ném còn', at); await m.shot('1-het-van'); await close(m);
  },
  async 'keo-co'() {
    // somebody who has played the old game many times still gets the simple match first
    const m = await match('keo-co', 1, { 'langta.life': '{"games":9}' }), S = () => m.page.evaluate(() => window.__state()), see = (q) => m.page.locator(q).filter({ visible: true }).count(); await m.shot('1-cach-choi');
    say(!(await see('.tug-brace')) && !(await see('.tug-breath')), 'Kéo co: ván đầu không có Ghì, không có thanh hơi'); await m.page.click('#howto .big'); await m.step(400); const at = await button(m); say((await S()).s.pulled === 0, 'Kéo co: đứng xem 7 giây thì trận chưa chạy', await m.text('.tug-now')); await m.shot('2-cho-nhip');
    const press = async () => { await m.page.keyboard.press(' '); await m.step(1); };
    for (let k = 0; k < 6; k++) { await press(); await m.step(9); } await m.shot('3-bam-loan'); say(/một lần|sớm|trễ/.test(await m.text('.tug-now')), 'Kéo co: bấm loạn thì có lời', await m.text('.tug-now'));
    const onBeat = async (late, shot) => { if (shot) { await m.page.evaluate(beatFor, [late, 300]); await m.shot(shot); } return m.page.evaluate(beatFor, [late, 20000]); };
    // the first match too has its mini game: told of ahead, waiting for you; begun and left undone it costs nothing
    let s = await onBeat(0.08, '4-dang-keo'); say(s.s.pause > 0, 'Kéo co: ván đầu có mini game'); say(await m.page.evaluate(() => globalThis.__soon?.length === 3), 'Kéo co: mini game được báo trước 3, 2, 1', await m.page.evaluate(() => JSON.stringify(globalThis.__soon))); await m.step(45); await m.shot('4-mini-van-dau');
    await m.page.locator('.tug-mini .hint').first().click({ force: true }); await m.step(840); say(!(await see('.tug-mini')), 'Kéo co: mini game bỏ dở thì kéo tiếp');
    s = await onBeat(0.08); say(s.over && s.winner === 1, 'Kéo co: ván đầu, bấm hơi trễ vẫn thắng'); const [x, y] = await m.page.evaluate(() => { const b = document.querySelector('#again').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await m.tap([x, y], 2); say(!!(await m.text('#result')), 'Kéo co: cú bấm theo đà lúc vừa thắng không mở ván mới'); await onward(m, 'Kéo co', at); await m.shot('5-thang');
    // again: now with a mini game, each of the three kinds in turn, played by the way it shows
    await m.page.click('#again'); await m.step(100); await m.page.waitForTimeout(300); await m.shot('6-van-hai'); say(await see('#practice') === 1, 'Kéo co: ván sau có nút Ván tập'); await m.page.click('#howto .big'); s = await onBeat(0); say(s.s.pause > 0, 'Kéo co: ván hai có mini game');
    await m.step(900); say((await S()).s.p.me.mini !== '', 'Mini game: nhìn 15 giây, đồng hồ vẫn chờ', await m.text('.tug-mini .note')); await m.shot(`7-${(await S()).s.p.me.mini}`); await m.close();
  },
};
for (const g of only.length ? only : Object.keys(PLAY)) await PLAY[g]();
await browser.close(); site.close(); process.exit(wrong.length ? 1 : 0);
