import { mkdirSync, writeFileSync } from 'node:fs'; import { serve, launch, open } from './browser.mjs';
const out = process.argv[2], site = await serve(), browser = await launch(); mkdirSync(out, { recursive: true });
const { page } = await open(browser, `${site.url}?at=41,8`, { saved: { 'langta.avatar': '{"name":"An"}', 'langta.guard': '{"level":3}' }, width: 960, height: 540 });
for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 400) throw 1; await page.waitForTimeout(100); }
await page.click('#enter'); await page.evaluate(() => __step(30));
await page.evaluate(() => { const { s, view } = langta; s.player = { ...s.player, x: 41, z: 6, vx: 0, vz: 0, swim: true, on: 'deep', face: Math.PI }; view.view.yaw = Math.PI; __step(30, 1); });
await page.keyboard.down('w');
for (let i = 0; i < 16; i++) { await page.evaluate(() => __step(9, 1)); await page.waitForTimeout(50); writeFileSync(`${out}/cau-${String(i).padStart(2, '0')}.png`, await page.screenshot()); console.log(i, await page.evaluate(() => { const { camera, renderer } = __drawn; return JSON.stringify({ p: [langta.s.player.x, langta.s.player.z, langta.s.player.swim].map((v) => +(+v).toFixed(2)), c: camera.position.toArray().map((v) => +v.toFixed(2)), near: camera.near, far: camera.far, rev: renderer.capabilities.reverseDepthBuffer, log: renderer.capabilities.logarithmicDepthBuffer }); })); }
await browser.close(); site.close();
