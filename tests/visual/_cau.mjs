import { mkdirSync, writeFileSync } from 'node:fs'; import { serve, launch, open } from './browser.mjs';
const out = process.argv[2], site = await serve(), browser = await launch(); mkdirSync(out, { recursive: true });
const { page } = await open(browser, `${site.url}?at=36.5,9`, { saved: { 'langta.avatar': '{"name":"An"}', 'langta.guard': '{"level":3}' }, width: 960, height: 540 });
for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 400) throw 1; await page.waitForTimeout(100); }
await page.click('#enter'); await page.evaluate(() => { langta.view.view.yaw = Math.PI / 2; __step(60); });
await page.keyboard.down('w'); for (let i = 0; i < 8; i++) { await page.evaluate(() => __step(24, 1)); writeFileSync(`${out}/vit-${i}.png`, await page.screenshot()); console.log(i, await page.evaluate(() => JSON.stringify([langta.s.player.x, langta.s.player.z, langta.s.player.swim]))); }
await browser.close(); site.close();
