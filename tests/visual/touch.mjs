// Pictures to look at before the long checks: each game with the people round it and you on a walk about the yard, and what grows where you have just trodden.
//   node tests/visual/touch.mjs <out dir>        then: python3 tests/visual/touch.py <out dir> <prefix> 4        (in CI: a commit that says [soi]; the sheets are on the branch "soi")
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch, open } from './browser.mjs';
import { PATCHES } from '../../src/game/village.js';

const out = process.argv[2], site = await serve(), browser = await launch(); mkdirSync(out, { recursive: true });
const saved = { 'langta.avatar': '{"name":"An","outfit":"ba-ba","shirt":15420221,"hat":"la"}', 'langta.guard': '{"level":3}', 'langta.life': '{"xu":10,"bag":{}}' };
const { page } = await open(browser, `${site.url}?at=0,30`, { saved, width: 960, height: 540 });
const run = (secs) => page.evaluate((n) => __step(n, 1), Math.round(secs * 60)), snap = async (n) => { await page.waitForTimeout(60); await page.evaluate(() => __step(2)); writeFileSync(`${out}/${n}.png`, await page.screenshot()); };
const hold = async (key, secs) => { await page.keyboard.down(key); await run(secs); }, shown = (q) => page.locator(q).first().isVisible();
for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 400) throw new Error('làng không mở được'); await page.waitForTimeout(100); }
await page.click('#enter'); await run(0.5);

const bed = PATCHES.find((p) => p.kind === 'bed'), rice = PATCHES.find((p) => p.kind === 'rice');
for (const [name, x, z, yaw, secs] of [['luong-rau', bed.x, bed.z - 2.6, 0, 0.9], ['ruong-lua', rice.x, rice.z, 0.3, 0.6]]) {
  await page.evaluate(([x, z, yaw]) => { const { s, view } = langta; s.player = { ...s.player, x, z, vx: 0, vz: 0, face: yaw }; view.view.yaw = yaw; __step(60, 1); }, [x, z, yaw]);
  await hold('w', secs); await page.keyboard.up('w'); await run(0.3); await snap(name); await run(1); await snap(name + '-sau-1-giay'); await run(8);
}
const names = ['caro', 'o-an-quan', 'co-ganh', 'nhay-day', 'keo-co', 'nem-con'];
for (let i = 0; i < names.length; i++) {
  await page.click('#menu-btn'); await page.click(`#game-cards button:nth-child(${i + 1})`); await page.click(`#modes button:nth-child(${i ? 1 : 3})`); await page.click('#vs-bot');
  for (let k = 0; k < 100 && !(await page.evaluate(() => { __step(1); return document.querySelector('#turn').innerText || document.querySelector('#howto button')?.offsetParent; })); k++) await page.waitForTimeout(50);
  if (await shown('#howto button')) await page.click('#howto button');
  await run(3); await snap(`tro-${names[i]}`);
  if (await shown('#stroll-btn')) await page.click('#stroll-btn');
  for (let k = 0; k < 60 && !(await shown('#play .stick')); k++) { if (names[i] === 'nem-con' && await shown('#act-btn')) await page.click('#act-btn', { timeout: 500 }).catch(() => {}); await run(1.5); } // until the game can do without you
  await hold('d', 1.3); await snap(`dao-${names[i]}`); await page.keyboard.up('d'); await page.click('#quit'); await run(0.2);
}
await browser.close(); site.close();
