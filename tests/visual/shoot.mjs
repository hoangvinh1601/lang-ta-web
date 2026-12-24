// Walks the picture tour (tour.json) in the real page and saves what check.py needs, then opens every game and screen.
//   node tests/visual/shoot.mjs <out dir> [part/of]      (three parts can run side by side)
// Per spot: the same files as the Godot build's shoot.gd, so one check.py judges both.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { serve, launch, open } from './browser.mjs';

const [out, share = '0/1'] = process.argv.slice(2), [part, of] = share.split('/').map(Number);
const tour = JSON.parse(readFileSync(new URL('tour.json', import.meta.url)));
mkdirSync(out, { recursive: true });
const site = await serve(), browser = await launch(), info = { spots: {}, screens: {}, errors: [] };
const saved = { 'langta.guard': '{"level":3}', 'langta.avatar': JSON.stringify({ name: 'Bạn', outfit: 'ba-ba', shirt: 0xeb4b3d, hat: 'la' }), 'langta.life': readFileSync(new URL('life.json', import.meta.url), 'utf8') };

// words and buttons that stick out of the window (what scrolls on purpose does not count)
const offScreen = (page) => page.evaluate(() => { const scrolls = (e) => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowY)) return true; return false; }; return [...document.querySelectorAll('button, h1, h2, h3, p, .chip, .tag, legend, label')].filter((e) => {
  if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || !e.textContent.trim() || e.closest('.bubbles')) return false;
  if (scrolls(e)) return false;
  const r = e.getBoundingClientRect(); return r.width > 1 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1);
}).map((e) => `lòi ra ngoài: ${e.textContent.trim().slice(0, 40)}`).concat((() => { // and a button you cannot press because something lies on its middle
  const shown = (q) => [...document.querySelectorAll(q)].find((e) => e.checkVisibility({ visibilityProperty: true })), top = shown('#howto:not([hidden]), #result:not([hidden])') || shown('.screen:not([hidden])') || shown('#village .panel:not([hidden])') || document.querySelector('#village');
  return [...top.querySelectorAll('button')].filter((e) => {
    if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || scrolls(e)) return false;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const hit = document.elementFromPoint(x, y); return hit && !e.contains(hit) && !hit.closest('.toast');
  }).map((e) => `bị che, không bấm được: ${e.textContent.trim().slice(0, 40)}`);
})()).concat((() => { // nor may words or controls of the match lie on each other
  const on = [...document.querySelectorAll('#play:not([hidden]) :is(.chip, button, .stick, .swing, .tug-meter, #mini)')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.panel') && !e.disabled).map((e) => [e, e.getBoundingClientRect()]);
  return on.flatMap(([e, a], i) => on.slice(i + 1).filter(([f, b]) => !e.contains(f) && !f.contains(e) && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6).map(([f]) => `đè lên nhau: ${e.id || e.className} và ${f.id || f.className}`));
})()); });

// the village is up: models in and merged. The clock only moves when told, so keep telling it.
const built = async (page) => {
  for (let i = 0; !(await page.evaluate(() => { __step(2, 0); return !document.querySelector('#enter').disabled; })); i++) { if (i > 600) throw new Error('làng không dựng xong sau 60 giây'); await page.waitForTimeout(100); }
  await page.evaluate(() => __at(30));
};
const spots = tour.filter((_, i) => i % of === part);
{
  const { page, errors, close } = await open(browser, `${site.url}?at=0,41`, { saved });
  await page.waitForFunction(() => window.langta, null, { polling: 50 }); await built(page); await page.click('#enter');
  const canvas = page.locator('#village-view'), snap = async (n) => { writeFileSync(`${out}/${n}.png`, await page.screenshot({ type: 'png' })); };
  const only = async (n) => { await page.evaluate(() => { document.body.classList.add('shot'); const d = window.__drawn; d.renderer.render(d.scene, d.camera); }); await snap(n); };
  // what neighbours happen to say changes with the smallest edit: no bubbles in the pictures
  await page.addStyleTag({ content: '.shot #village > :not(#village-view), .shot .screen, .shot .toast { display: none !important } .bubbles { visibility: hidden }' });
  await page.evaluate(() => { langtaPerf.age = -1e9; }); // no quality steps while we look
  for (const s of spots) {
    const go = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const { s, view } = langta; Object.assign(s.player, { x, z, face: yaw }); s.act = null; s.lift = 0; view.view.yaw = yaw; s.vel = { x: 0, z: 0 }; __step(120); }, [x, z, yaw]);
    await go(s.x, s.z, s.yaw * Math.PI / 180); await page.waitForTimeout(50); await page.evaluate(() => __step(2));
    if (s.do) { await page.evaluate((n) => { document.querySelector('#act').click(); __step(n); }, Math.round(s.do * 60)); }
    await snap(s.id);
    const row = { ...(await page.evaluate(() => { const i = __drawn.renderer.info.render; return { draws: i.calls, tris: i.triangles }; })), ui: await offScreen(page) };
    await page.evaluate(() => {
      const { scene } = __drawn, p = langta.s.player, skinned = (c) => { let y = false; c.traverse((o) => { y ||= o.isSkinnedMesh; }); return y; };
      window.__me = scene.children.find((c) => c.visible && Math.hypot(c.position.x - p.x, c.position.z - p.z) < 0.01 && skinned(c));
      window.__ring = []; __me.traverse((o) => { if (/Ring|Torus/.test(o.geometry?.type)) { o.visible = false; __ring.push(o); } }); // the ring under your feet is not you
      window.__parts = scene.children.filter((c) => c.visible && !c.isLight && !c.isCamera);
    });
    const show = (f) => page.evaluate(f);
    await only(`${s.id}.all`);
    await show(() => { __me.visible = false; }); await only(`${s.id}.noplayer`);
    await show(() => { for (const c of __parts) c.visible = c === __me; }); await only(`${s.id}.player`);
    await show(() => { __me.visible = false; }); await only(`${s.id}.empty`);
    await show(() => { for (const c of [...__parts, ...__ring]) c.visible = true; document.body.classList.remove('shot'); });
    info.spots[s.id] = row; console.log(s.id, 'draws', row.draws, 'tris', row.tris, row.ui);
  }
  info.errors.push(...errors); await close();
}
// Every game and every screen, on a computer and on a phone held both ways: opens, plays 3 seconds, nothing sticks out.
const SIZES = [['', 1280, 720, false], ['dt-doc', 390, 844, true], ['dt-ngang', 844, 390, true]].filter((_, i) => i % of === part);
for (const [size, width, height, touch] of SIZES) {
  const { page, errors, close } = await open(browser, site.url, { saved, width, height, touch });
  await page.waitForFunction(() => document.querySelector('#game-cards button'), null, { polling: 50 });
  await page.addStyleTag({ content: '.bubbles { visibility: hidden }' }); // what neighbours happen to say is no part of the picture
  const run = (n) => page.evaluate((n) => __step(n), n), note = async (id) => {
    const tag = size ? `${id}@${size}` : id; info.screens[tag] = { ui: await offScreen(page), ...(await page.evaluate(() => { const i = __drawn.renderer.info.render; return { draws: i.calls, tris: i.triangles }; })) };
    writeFileSync(`${out}/man-${tag}.png`, await page.screenshot({ animations: 'disabled' }));
  };
  const aside = async (q) => { if (await page.locator('#more-btn').isVisible()) await page.click('#more-btn'); await page.click(q); }; // where the row is short, four buttons are behind "Thêm"
  await built(page); await note('mo-dau');
  await page.click('#enter'); await run(60); await note('lang');
  await aside('#avatar-btn'); await page.waitForTimeout(300); await run(5); await note('tao-nhan-vat'); await page.click('#creator .done');
  await run(5); await aside('#set-btn'); await note('cai-dat'); await page.keyboard.press('Escape');
  await page[touch ? 'tap' : 'click']('#menu-btn'); await run(5); await note('chon-tro'); // a finger again, after Escape
  let at = 45; const play = async (id, card, mode) => { // every match starts from its own fixed moment, whatever loaded late before it
    await page.click(`#game-cards button:nth-child(${card})`); await page.click(`#modes button:nth-child(${mode})`); if (id === 'san-caro') await note('chon-che-do');
    await page.evaluate((s) => __at(s), at += 15); await page.click('#vs-bot'); await page.waitForLoadState('networkidle'); await run(20); await page.waitForTimeout(500);
    const start = page.locator('#howto button:visible').last(); if (await start.count()) await start.click();
    await run(180); await note(id); await page.click('#quit'); await run(3); await page.click('#menu-btn');
  };
  for (const [id, card, mode] of [['ban-caro', 1, 1], ['san-caro', 1, 3], ['o-an-quan', 2, 1], ['co-ganh', 3, 1], ['nhay-day', 4, 1], ['keo-co', 5, 1], ['nem-con', 6, 1]]) await play(id, card, mode);
  info.errors.push(...errors.map((e) => `${size || 'máy tính'}: ${e}`)); await close();
}
await browser.close(); site.close();
writeFileSync(`${out}/info${part}.json`, JSON.stringify(info, null, 1));
