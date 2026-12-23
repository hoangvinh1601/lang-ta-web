// Goes through every screen and every game, the way a player does in a long evening, and counts what stays behind:
// live pictures (WebGL contexts), buffers made while nothing changes, and loops still running after their panel closed.
//   CHROMIUM=/path/to/chromium node tests/perf/rooms.mjs        exit 1 when something is left behind
import { serve, launch, open } from '../visual/browser.mjs';

const site = await serve(), browser = await launch();
const { page, errors } = await open(browser, `${site.url}package.json`, { width: 320, height: 180 }), why = []; // any page of the site, to put the counters in before the game starts
await page.addInitScript(() => {
  const n = (window.__left = { ctx: [], made: 0, loops: 0 }), G = WebGL2RenderingContext.prototype, C = HTMLCanvasElement.prototype, get = C.getContext;
  C.getContext = function (t, a) { const c = get.call(this, t, a); if (/webgl/.test(t) && c && !n.ctx.includes(c)) n.ctx.push(c); return c; };
  for (const k of ['createBuffer', 'createTexture']) { const f = G[k]; G[k] = function () { n.made++; return f.call(this); }; }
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
await click('#creator .done'); await look('làng', { pictures: 1, loops: 1 });
await click('#avatar-btn'); await step(5); await click('#creator .done');
await page.evaluate(() => { langta.life.home ??= { kind: 'rent', at: 0, decor: { giua: 'ban-ghe', 'goc-trai': 'chong-tre' } }; const p = langta.s.player; langta.s.player = { ...p, x: -11, z: 22.3 }; });
await step(90); await look('trong nhà của bạn', { pictures: 1, loops: 1 }); await click('#act'); await step(5); await click('.jobbox [data-close]');
await page.evaluate(() => { const p = langta.s.player; langta.s.player = { ...p, x: -12, z: 34.6 }; }); await step(90);
await page.evaluate(() => langta.jobs.run({ kind: 'catch' })); await step(5); await click('.jobbox [data-close]');
await look('làng, đóng hết bảng', { pictures: 1, loops: 1 });
const cards = await page.evaluate(() => document.querySelectorAll('#game-cards button').length);
for (let g = 0; g < cards; g++) for (const mode of [0, 1]) {
  const name = await page.evaluate(([g, m]) => { const b = document.querySelectorAll('#game-cards button')[g]; b.click(); const c = document.querySelectorAll('#modes button')[m]; c.click(); return `${b.textContent}, ${c.firstChild.textContent}`; }, [g, mode]);
  if (await page.evaluate(() => document.querySelector('#vs-bot').hidden)) { await click('#setup .back'); await click('#home .back'); continue; } // online only
  await click('#vs-bot');
  for (let i = 0; i < 100 && !(await page.evaluate(() => { __step(1); return document.querySelector('#turn').innerHTML !== ''; })); i++) await page.waitForTimeout(20);
  await look(name, { pictures: 2, loops: 1 });
  await click('#quit'); await step(3); await page.evaluate(() => { document.querySelector('#turn').innerHTML = ''; });
}
await look('làng, sau mọi trò', { pictures: 1, loops: 1 });
await browser.close(); site.close();
why.push(...errors); for (const e of errors) console.log('HỎNG', e);
process.exit(why.length ? 1 : 0);
