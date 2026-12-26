// Goes through every screen and every game, the way a player does in a long evening, and counts what stays behind:
// live pictures (WebGL contexts: one for every screen, and a small one for the picture inside a panel), buffers made while nothing changes, loops still running after their panel closed, and then,
// with every game opened a second and a third time, whatever the page still holds of the matches that are over.
//   CHROMIUM=/path/to/chromium node tests/perf/rooms.mjs        exit 1 when something is left behind
import { serve, launch, open } from '../visual/browser.mjs';

const site = await serve(), browser = await launch();
const { page, errors } = await open(browser, `${site.url}package.json`, { width: 320, height: 180 }), why = []; // any page of the site, to put the counters in before the game starts
await page.addInitScript(() => {
  const n = (window.__left = { ctx: [], made: 0, loops: 0, live: 0, shaders: 0 }), G = WebGL2RenderingContext.prototype, C = HTMLCanvasElement.prototype, get = C.getContext;
  C.getContext = function (t, a) { const c = get.call(this, t, a); if (/webgl/.test(t) && c && !n.ctx.includes(c)) n.ctx.push(c); return c; };
  for (const k of ['createBuffer', 'createTexture']) { const f = G[k]; G[k] = function () { n.made++; n.live++; return f.call(this); }; }
  for (const k of ['deleteBuffer', 'deleteTexture']) { const f = G[k]; G[k] = function (o) { if (o) n.live--; return f.call(this, o); }; }
  const link = G.linkProgram; G.linkProgram = function (p) { if (this === n.ctx[0]) n.shaders++; return link.call(this, p); }; // of the one big picture; the small one in a panel has its own
  const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { n.loops++; return raf(f); };
});
await page.goto(`${site.url}?at=-12,34.6`);
const step = (n) => page.evaluate((n) => __step(n, 1), n), click = (q) => page.evaluate((q) => document.querySelector(q).click(), q);
const now = () => page.evaluate(() => { __left.loops = 0; __left.made = 0; __step(12, 12); return { pictures: __left.ctx.filter((c) => !c.isContextLost()).length, made: __left.made, loops: __left.loops / 12 }; });
async function look(where, { pictures, loops }) {
  await step(60); let n = await now();
  for (let i = 0; i < 8 && n.made > 4; i++) { await page.waitForTimeout(250); n = await now(); } // a model still arriving stops by itself, a leak never does
  const bad = n.pictures > pictures || n.loops > loops || n.made > 4;
  console.log(`${bad ? 'HỎNG' : 'ok  '} ${where}: ${n.pictures} khung hình 3D sống (tối đa ${pictures}), ${n.loops} vòng lặp (tối đa ${loops}), ${n.made} bộ đệm mới trong lúc đứng yên`);
  if (bad) why.push(where);
}
for (let i = 0; i < 600 && !(await page.evaluate(() => { __step(2, 0); return !document.querySelector('#enter').disabled; })); i++) await page.waitForTimeout(50);
await look('màn mở đầu', { pictures: 1, loops: 1 });
await click('#enter'); await look('tạo nhân vật', { pictures: 2, loops: 2 });
await click('#creator .done'); await look('làng', { pictures: 2, loops: 1 });
await click('#avatar-btn'); await step(5); await click('#creator .done');
await page.evaluate(() => { langta.life.home ??= { kind: 'rent', at: 0, decor: { giua: 'ban-ghe', 'goc-trai': 'chong-tre' } }; const p = langta.s.player; langta.s.player = { ...p, x: -11, z: 22.3 }; });
await step(90); await look('trong nhà của bạn', { pictures: 2, loops: 1 }); await click('#act'); await step(5); await click('.jobbox [data-close]');
await page.evaluate(() => { const p = langta.s.player; langta.s.player = { ...p, x: -12, z: 34.6 }; }); await step(90);
await page.evaluate(() => langta.jobs.run({ kind: 'catch' })); await step(5); await click('.jobbox [data-close]');
await look('làng, đóng hết bảng', { pictures: 2, loops: 1 });
const cards = await page.evaluate(() => document.querySelectorAll('#game-cards button').length);
async function games(watch) {
  for (let g = 0; g < cards; g++) for (const mode of [0, 1]) {
    const name = await page.evaluate(([g, m]) => { const b = document.querySelectorAll('#game-cards button')[g]; b.click(); const c = document.querySelectorAll('#modes button')[m]; c.click(); return `${b.textContent}, ${c.firstChild.textContent}`; }, [g, mode]);
    if (await page.evaluate(() => document.querySelector('.tutorial') !== null)) { await click('.tutorial [data-a=close]'); await click('#home .back'); continue; }
    if (await page.evaluate(() => document.querySelector('#vs-bot').hidden)) { await click('#setup .back'); await click('#home .back'); continue; } // online only
    await click('#vs-bot');
    for (let i = 0; i < 100 && !(await page.evaluate(() => { __step(1); return document.querySelector('#turn').innerHTML !== ''; })); i++) await page.waitForTimeout(20);
    if (watch) await look(name, { pictures: 2, loops: 1 });
    else { if (await page.evaluate(() => document.querySelector('#howto button')?.offsetParent != null)) await click('#howto button'); for (let i = 0; i < 12; i++) await page.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); __step(50, 1); }); } // ten seconds of play: things are picked up, put down, turned over
    await click('#quit'); await step(3); await page.evaluate(() => { document.querySelector('#turn').innerHTML = ''; });
  }
}
const ready = await page.evaluate(() => __left.shaders); await games(true); const late = await page.evaluate(() => __left.shaders) - ready; if (late) why.push('mở trò còn phải dựng shader');
console.log(`${late ? 'HỎNG' : 'ok  '} mở lần lượt mọi trò: ${late} shader dựng lúc đang mở (tối đa 0, mỗi cái là một lần khựng)`);
await look('làng, sau mọi trò', { pictures: 2, loops: 1 });
// What a match leaves in the page, it leaves again each time; what is kept on purpose is there after the first time.
const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
async function held() {
  await step(60); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(100); }
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  // What lies on the page comes and goes with who is near and talks, so its elements are counted there; the rest, held by a script though no longer on the page, is what a match forgot.
  const [on, elements] = await page.evaluate(() => { const w = document.createTreeWalker(document); let n = 1, e = 0; while (w.nextNode()) { n++; e += w.currentNode.nodeType === 1; } return [n, e]; });
  return { kB: Math.round(m.JSHeapUsedSize / 1024), nodes: m.Nodes - on, elements, listeners: m.JSEventListeners, buffers: await page.evaluate(() => __left.live), pictures: await page.evaluate(() => __left.ctx.length) };
}
// The village sends a thing to the graphics card when it is first seen, whenever a villager happens to walk by. So all of it is
// seen once now, and whatever is added from here on belongs to a match.
await page.evaluate(() => { const hid = [], all = langtaPerf.scene; all.traverse((o) => { hid.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); __drawn.renderer.render(all, __drawn.camera); for (const [o, v, f] of hid) { o.visible = v; o.frustumCulled = f; } });
// Whether the last match got to its end by then is chance (its table is about 24 pieces, let go with the next one), so a thing counts as left behind when both rounds add it.
await games(false); const one = await held(); await games(false); const two = await held(); await games(false); const three = await held(), more = (k) => Math.min(two[k] - one[k], three[k] - two[k]);
const stays = more('kB') > 400 || more('nodes') > 20 || more('elements') > 5 || more('listeners') > 5 || more('buffers') > 4 || three.pictures > 2; if (stays) why.push('ván cũ còn trong bộ nhớ');
console.log(`${stays ? 'HỎNG' : 'ok  '} chơi thêm hai lượt mọi trò: bộ nhớ ${one.kB} → ${two.kB} → ${three.kB} KB (thêm tối đa 400), phần tử trên trang ${one.elements} → ${two.elements} → ${three.elements} (thêm tối đa 5), đã gỡ mà còn giữ ${one.nodes} → ${two.nodes} → ${three.nodes} (thêm tối đa 20), bộ nghe ${one.listeners} → ${two.listeners} → ${three.listeners} (thêm tối đa 5), bộ đệm trên card ${one.buffers} → ${two.buffers} → ${three.buffers} (thêm tối đa 4), đã tạo ${three.pictures} khung hình 3D trong cả buổi (tối đa 2)`);
await browser.close(); site.close();
why.push(...errors); for (const e of errors) console.log('HỎNG', e);
process.exit(why.length ? 1 : 0);
