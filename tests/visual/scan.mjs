// Walks round every house with the camera on three sides, and stands before every other thing (stalls, signs, posts,
// fences, villagers) with it at your back. Two questions: how much of the window is filled by what stands nearer than you do (a
// roof, a wall, leaves), and how much of you does it hide? The picture tour looks hard at a few chosen spots; this looks
// quickly at hundreds, because players do not stay on the chosen ones.
//   node tests/visual/scan.mjs <out dir> [part/of]        exit 1 when one spot is over budget.json "front" or "hidden"
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serve, launch, open } from './browser.mjs';
import { HOUSES } from '../../src/game/jobs.js';
import { PROPS, NPCS, WALLED, COLLIDERS, stepPlayer, groundY } from '../../src/game/village.js';

const out = process.argv[2], [part, of] = (process.argv[3] || '0/1').split('/').map(Number), { front: MOST, hidden: GONE, around, garden, garden_front: CLOSE } = JSON.parse(readFileSync(new URL('budget.json', import.meta.url)));
mkdirSync(out, { recursive: true });
// around: places in a house's own frame where a player can stand: along the hedge outside it, on the porch, in the yard. garden: between the wall, the hedge and the bananas, where a jump takes you and the wall is a metre away.
const spots = HOUSES.flatMap((h) => [...around, ...garden].flatMap(([a, b], i) => { const c = Math.cos(h.rot), s = Math.sin(h.rot), x = a * c + b * s, z = b * c - a * s; return [-90, 0, 90].map((turn) => [h.x + x, h.z + z, (Math.atan2(x, z) * 180 / Math.PI + 360 + turn) % 360, i < around.length ? MOST : CLOSE]); })).concat([...PROPS.filter((p) => p.r && !WALLED[p.kind]), ...NPCS.filter((n) => n.move.type === 'still').map((n) => ({ ...n.move, r: 0.4 }))].flatMap((p) => [0, 90, 180, 270].map((a) => [p.x + Math.sin(a * Math.PI / 180) * (p.r + 1.3), p.z + Math.cos(a * Math.PI / 180) * (p.r + 1.3), a]))
  .filter(([x, z]) => { const q = stepPlayer({ x, z, face: 0 }, 0, 0, 0.01, 0).p; return !q.swim && Math.hypot(q.x - x, q.z - z) < 0.05 && COLLIDERS.every((c) => Math.hypot(c.x - x, c.z - z) > c.r + 0.9); })).filter((_, i) => i % of === part);
const site = await serve(), browser = await launch();
const { page, errors } = await open(browser, `${site.url}?at=0,41`, { width: 480, height: 270, saved: { 'langta.guard': '{"level":3}', 'langta.avatar': '{"name":"Bạn"}' } });
await page.waitForFunction(() => window.__step);
let up = false; for (let i = 0; i < 600 && !up; i++) { up = await page.evaluate(() => { __step(2, 0); const e = document.querySelector('#enter'); if (e.disabled) return false; e.click(); return true; }); await page.waitForTimeout(50); }
const go = (at) => page.evaluate(([x, z, yaw]) => { const { s, view } = langta; Object.assign(s.player, { x, z, face: yaw * Math.PI / 180 }); s.vel = { x: 0, z: 0 }; for (const n of [30, 180]) { view.view.yaw = s.player.face; __step(n); } }, at); // the first turn also takes in the angle the camera had before; then the time to settle
const seen = [];
for (const at of spots) {
  await go(at);
  seen.push([...await page.evaluate((floor) => {
    const { renderer, scene, camera } = __drawn, V = camera.position.constructor, W = 96, H = 54, p = langta.s.player;
    const depth = new V(p.x, 0.9, p.z).sub(camera.position).dot(camera.getWorldDirection(new V())), was = { bg: scene.background, fog: scene.fog, far: camera.far };
    scene.background = was.bg.clone().set(0xff00ff); scene.fog = null; camera.far = Math.max(1, depth - 0.8); camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = false;
    renderer.render(scene, camera); // only what is nearer than the player, on pink
    const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d'); g.drawImage(renderer.domElement, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, q = new V(), me = [[0.2, 1], [2.2, -1]].map(([y, s]) => q.set(p.x, floor + y, p.z).applyMatrix4(camera.matrixWorldInverse).add(new V(0.3 * s, 0, 0)).applyMatrix4(camera.projectionMatrix).toArray()); let n = 0, on = 0, hid = 0;
    const mine = (i) => { const x = (i % W + 0.5) / W * 2 - 1, y = 1 - (Math.floor(i / W) + 0.5) / H * 2; return x < me[0][0] && x > me[1][0] && y > me[0][1] && y < me[1][1]; }; // where your body is
    for (let i = 0; i < W * H; i++) { const near = 255 - d[i * 4] + d[i * 4 + 1] + 255 - d[i * 4 + 2] > 230; if (mine(i)) { on++; hid += near; } if (near && q.set((i % W + 0.5) / W * 2 - 1, 1 - (Math.floor(i / W) + 0.5) / H * 2, 1).unproject(camera).y > 0.3) n++; } // not the ground at your feet
    scene.background = was.bg; scene.fog = was.fog; camera.far = was.far; camera.updateProjectionMatrix();
    return [n / (W * H), on ? hid / on : 0];
  }, groundY(at[0], at[1])), at.map((v, i) => (i < 3 ? +v.toFixed(1) : v))]);
}
// A square of plants near you is drawn in full; its light stand-in then only throws the shadow (render/world3d.js)
const twice = await page.evaluate(() => { const all = __drawn.scene.children, bad = []; for (const l of all) if (l.name === 'light') { const f = all.find((o) => o.name === 'plants' && String(o.userData.cell) === String(l.userData.cell)), was = f.visible, n = () => l.geometry.drawRange.count, got = [];
  l.onBeforeShadow(); got.push(n()); f.visible = true; l.onBeforeRender(); got.push(n()); f.visible = false; l.onBeforeRender(); got.push(n()); f.visible = was; if (String(got) !== 'Infinity,0,Infinity') bad.push(l.userData.cell); } return bad; });
seen.sort((a, b) => b[0] - a[0]); const over = seen.filter(([c, h, at]) => c > (at[3] ?? MOST) || h > GONE);
for (const [i, [, , at]] of over.slice(0, 3).entries()) { await go(at); writeFileSync(`${out}/che-${part}-${i}.png`, await page.screenshot()); }
await browser.close(); site.close();
const why = [...(over.length ? [`${over.length}/${spots.length} chỗ quanh nhà bị mái, tường hay lá phía trước che quá ${MOST * 100}% màn hình hoặc quá ${GONE * 100}% người chơi`] : []), ...(twice.length ? [`cây ở ${twice.length} ô bị vẽ hai lần hoặc mất bóng`] : []), ...(up ? [] : ['không mở được làng']), ...errors.slice(0, 3)];
writeFileSync(`${out}/scan${part}.json`, JSON.stringify({ why, worst: seen.slice(0, 8) }, null, 1));
for (const [c, h, at] of over) console.log(`HỎNG  che ${(c * 100).toFixed(0)}% màn hình, ${(h * 100).toFixed(0)}% người ở x ${at[0]}, z ${at[1]}, hướng ${at[2]}`);
console.log(`${spots.length} chỗ, ${over.length} chỗ bị che quá mức${twice.length ? `, HỎNG ${twice.length} ô cây vẽ hai lần` : ''}`); process.exit(why.length ? 1 : 0);
