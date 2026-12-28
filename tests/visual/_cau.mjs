import { mkdirSync, writeFileSync } from 'node:fs'; import { serve, launch, open } from './browser.mjs';
const out = process.argv[2], site = await serve(), browser = await launch(); mkdirSync(out, { recursive: true });
const { page } = await open(browser, `${site.url}?at=-11,38`, { saved: { 'langta.avatar': '{"name":"An"}', 'langta.guard': '{"level":3}' }, width: 1536, height: 864, dpr: 0.6 });
for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 400) throw 1; await page.waitForTimeout(100); }
await page.click('#enter'); await page.evaluate(() => __step(60)); const shot = async (n) => writeFileSync(`${out}/${n}.png`, await page.screenshot());
const V = await page.evaluate(async () => { const V = await import('/src/game/village.js'); return { dinh: V.PROPS.find((p) => p.kind === 'dinh'), school: V.PROPS.find((p) => p.kind === 'school') }; });
await shot('nha-1'); for (const k of ['dinh', 'school']) { await page.evaluate(([x, z]) => { const { s } = langta; s.player = { ...s.player, x, z, vx: 0, vz: 0 }; __step(90); }, [V[k].x, V[k].z]); await shot(`nha-${k}`); }
await page.evaluate(async () => { const V = await import('/src/game/village.js'), n = V.NPCS.find((q) => q.id === 'ti-lem') || V.NPCS.find((q) => q.game === 'caro'), q = V.npcPos(n, langta.s.t); const { s } = langta; s.player = { ...s.player, x: q.x, z: q.z + 1.8, vx: 0, vz: 0 }; __step(60); });
await shot('phim-1'); const keys = () => page.evaluate(() => [...document.querySelectorAll('.near button:not([hidden])')].map((b) => [b.textContent, b.dataset.key, getComputedStyle(b, '::after').content])); console.log(JSON.stringify(await keys()));
await page.keyboard.press('f'); await page.evaluate(() => __step(120)); await shot('phim-2'); console.log(await page.evaluate(() => document.querySelector('#modes')?.checkVisibility() + ' ' + document.activeElement?.id));
await browser.close(); site.close();
