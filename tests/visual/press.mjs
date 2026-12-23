// Presses the real buttons of the real page: talking, bag, market, house, settings, a match and its result, a room.
//   node tests/visual/press.mjs [words of the checks to run]
// The clock is the test's own (browser.mjs), so waiting costs nothing and every run is the same.
import { serve, launch, open } from './browser.mjs';
import { startServer } from '../../server/server.js';
import { NPCS, SPOTS } from '../../src/game/village.js';
import { FRUIT_TREES } from '../../src/game/jobs.js';

const only = process.argv.slice(2).join(' '), site = await serve(), browser = await launch(), checks = [];
const check = (name, how, f) => { if (name.includes(only)) checks.push([name, how, f]); };
const is = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: ${JSON.stringify(got)}, phải là ${JSON.stringify(want)}`); };
const LEM = NPCS.find((n) => n.game === 'caro'), NAM = NPCS.find((n) => n.id === 'ba-nam'), SHOP = NPCS.find((n) => n.shop);
const at = (id) => { const s = SPOTS.find((x) => x.id === id); return [s.x, s.z]; };

// how: { life, where: [x, z], query, before }. The player stands in the village, with a character of their own.
async function play({ life, where = [0, 30], query = '', before, saved = {} } = {}) {
  const p = await open(browser, `${site.url}?at=${where}${query}`, { saved: before ? {} : { 'langta.avatar': '{"name":"An"}', 'langta.guard': '{"level":0}', ...(life ? { 'langta.life': JSON.stringify({ xu: 10, bag: {}, ...life }) } : {}), ...saved }, before });
  const { page } = p, outside = []; page.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  const go = {
    ...p, outside,
    run: (secs) => page.evaluate((n) => __step(n, 0), Math.round(secs * 60)),
    text: (q) => page.locator(q).first().textContent(),
    shown: (q) => page.locator(q).first().isVisible(),
    press: async (q) => { await page.locator(q).first().click({ timeout: 20000 }); await page.evaluate(() => __step(2, 0)); },
    life: () => page.evaluate(() => JSON.parse(JSON.stringify(langta.life))),
    stand: async (x, z) => { await page.evaluate(([x, z]) => { langta.s.player = { ...langta.s.player, x, z, vx: 0, vz: 0 }; __step(3, 0); }, [x, z]); },
    beside: async (n) => { const [x, z] = await page.evaluate(async (id) => { const V = await import('/src/game/village.js'), q = V.npcPos(V.NPCS.find((n) => n.id === id), langta.s.t); return [q.x, q.z]; }, n.id); for (const [a, b] of [[1.4, 0], [0, 1.4], [-1.4, 0], [0, -1.4]]) { await go.stand(x + a, z + b); if ((await go.text('#talk')).includes(n.name) && await go.shown('#talk')) return; } throw new Error(`không đứng cạnh ${n.name} được`); },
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
// ---------- what was begun in the village ends when you leave it ----------
check('rời làng thì lời mời chơi hết hiệu lực', {}, async (g) => {
  await g.beside(LEM); await g.press('#talk'); await g.run(0.3); await g.press('#avatar-btn'); await g.run(3); is(await g.screen(), 'creator', 'màn');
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
  is(await g.text('#act'), 'Leo cây hái xoài', 'nút'); await g.press('#act'); await g.run(0.4); await g.stand(0, 30); await g.run(4); is((await g.life()).bag, {}, 'túi');
  await g.stand(FRUIT_TREES[1].x + 1.6, FRUIT_TREES[1].z); await g.press('#act'); await g.run(4); is((await g.life()).bag, { 'trai-xoai': 2 }, 'túi khi leo xong');
});
// ---------- bag, gifts, market ----------
check('quà tới đúng người ghi trên nút', { life: { bag: { 'banh-bo': 3 } } }, async (g) => {
  await g.beside(LEM); await g.press('#bag-btn'); is(await g.text('[data-gift]'), `Tặng ${LEM.name}`, 'nút'); await g.beside(NAM); await g.press('[data-gift]'); is(Object.keys((await g.life()).friends), [LEM.id], 'người nhận');
  await g.stand(0, 30); await g.press('[data-gift]'); is((await g.life()).friends[LEM.id], 2, 'quà thứ hai');
});
check('mua, bán ở chợ', { life: { xu: 9, bag: { 'ca-ro': 1 } } }, async (g) => {
  await g.beside(SHOP); await g.press('#talk'); await g.run(1); await g.press('[data-sell="ca-ro"]'); await g.press('[data-buy="ban-ghe"]'); await g.press('[data-buy="ban-ghe"]');
  const l = await g.life(); is([l.xu, l.bag], [3, { 'ban-ghe': 1 }], 'xu và túi'); await g.press('#bag [data-close]'); is(await g.shown('#bag'), false, 'túi');
});
// ---------- a house, songs ----------
check('xây nhà: trả tiền, đợi thợ, vào nhà, bày đồ', { life: { xu: 100, bag: { 'ban-ghe': 1 } }, where: at('build') }, async (g) => {
  is(await g.text('#act'), 'Xây nhà (60 xu)', 'nút'); await g.press('#act'); await g.run(1.5); is([(await g.life()).xu, /^Thợ đang xây/.test(await g.text('#act'))], [40, true], 'xu, nút');
  await g.run(60); is(await g.text('#act'), 'Vào nhà của bạn', 'nút'); await g.press('#act'); await g.press('[data-put="ban-ghe"]'); is((await g.life()).home.decor, { giua: 'ban-ghe' }, 'đồ trong nhà'); await g.press('.jobbox [data-close]');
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
// ---------- settings ----------
check('gửi báo lỗi thì nói rõ ai cũng đọc được', {}, async (g) => { await g.press('#set-btn'); if (!/ai cũng đọc được/.test(await g.text('#settings'))) throw new Error('chưa nói'); });
check('xoá dữ liệu thì hỏi lại', { life: { xu: 77 } }, async (g) => {
  await g.press('#set-btn'); let asked = 0; g.page.on('dialog', (d) => { asked++; d.dismiss(); }); await g.page.click('[data-wipe]'); is([asked, (await g.life()).xu], [1, 77], 'hỏi, xu còn');
});
check('tắt nhạc thì lần sau vẫn tắt', { saved: { 'langta.music': '-1' } }, async (g) => { is(await g.text('#music-btn'), 'Nhạc: tắt', 'nút'); });
check('trình duyệt chặn lưu dữ liệu: vẫn chơi được', { before: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }) }, async (g) => {
  await g.press('#enter'); await g.press('#creator .done'); await g.run(1); is(await g.screen(), 'village', 'màn');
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
const queue = [...checks]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
console.log(`${checks.length} việc, ${bad} hỏng`); await browser.close(); site.close(); await server.close(); process.exit(bad ? 1 : 0);
