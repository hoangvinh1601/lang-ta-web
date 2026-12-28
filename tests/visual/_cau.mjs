import { mkdirSync, writeFileSync } from 'node:fs'; import { serve, launch, open } from './browser.mjs';
const out = process.argv[2], site = await serve(), browser = await launch(), first = process.env.SIZE === '1536x864'; mkdirSync(out, { recursive: true });
const info = (page) => page.evaluate(() => { const { scene } = __drawn, r = []; scene.traverse((o) => { if (!o.isSkinnedMesh) return; let v = true, g = o; for (let q = o; q; q = q.parent) { v &&= q.visible; g = q.parent === scene ? q : g; } const p = langta.s.player; if (Math.hypot(g.position.x - p.x, g.position.z - p.z) > 0.6) return; const b = o.skeleton.bones[0]; r.push({ v, y: +g.position.y.toFixed(2), n: o.geometry?.attributes.position?.count, draw: [o.geometry.drawRange.start, String(o.geometry.drawRange.count)], sc: g.scale.x, b: b.matrixWorld.elements.slice(12, 15).map((k) => +k.toFixed(2)), sp: o.boundingSphere?.radius, cull: o.frustumCulled, layer: o.layers.mask, mat: o.material.visible + ' ' + o.material.opacity }); }); return JSON.stringify({ r, p: [langta.s.player.x, langta.s.player.z], room: !!langta.view.door.room, dark: langta.view.door.dark, air: langta.s.player.air }); });
async function go(name, at, saved, act) {
  const { page, errors } = await open(browser, `${site.url}?at=${at}`, { saved: { 'langta.guard': '{"level":3}', ...saved }, width: 1200, height: 675, dpr: 0.7 });
  for (let i = 0; !(await page.evaluate(() => { globalThis.__step?.(2, 0); return document.querySelector('#enter')?.disabled === false; })); i++) { if (i > 400) throw 1; await page.waitForTimeout(100); }
  await page.click('#enter'); let k = 0; const snap = async () => { writeFileSync(`${out}/${name}-${k}.png`, await page.screenshot()); console.log(name, k++, await info(page)); };
  await act(page, snap); if (errors.length) console.log(name, 'LOI', errors.join('; ')); await page.close();
}
const An = { 'langta.avatar': '{"name":"An"}' }, Ban = { 'langta.avatar': '{"name":"An","outfit":"ba-ba","shirt":15420221,"hat":"la"}' }, step = (page, n, d = 1) => page.evaluate(([n, d]) => __step(n, d), [n, d]);
const still = async (page, snap) => { await step(page, 60); await snap(); await step(page, 1); await snap(); await step(page, 30, 30); await snap(); };
if (first) { await go('dung-an', '-11,38', An, still); await go('dung-ban', '-11,38', Ban, still); await go('dung-dinh', '0,-9', An, still); }
else await go('di-vao', '-6,38', An, async (page, snap) => { // on foot from the road, in at the door, about the room and out again
  await step(page, 60, 5); await snap(); const face = (yaw) => page.evaluate((y) => { langta.view.view.yaw = y; }, yaw); await face(-Math.PI / 2); await step(page, 10, 3); await page.keyboard.down('w'); for (let i = 0; i < 9; i++) { await step(page, 20, 5); await snap(); } await page.keyboard.up('w'); await step(page, 40, 5); await snap(); await page.keyboard.down('s'); for (let i = 0; i < 8; i++) { await step(page, 20, 5); await snap(); } });
await browser.close(); site.close();
