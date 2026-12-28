// Nhận toạ độ màn hình và phím, không nhận mã. Đồng hồ của game đứng yên giữa hai lệnh, để có giờ nhìn ảnh.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { serve, launch, open } from './game/tests/visual/browser.mjs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8 }), nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const site = await serve(), browser = await launch(), end = Date.now() + 44 * 60e3;
let page, close, errors = [], touch, cdp, at = [0, 0], done = 0;
const num = (v, lo, hi) => { if (typeof v !== 'number' || !(v >= lo && v <= hi)) throw new Error('số sai: ' + v); return v; }, pt = (p) => [num(p?.[0], -50, 2000), num(p?.[1], -50, 2000)];
const KEYS = /^(Key[A-Z]|Digit\d|Arrow(Up|Down|Left|Right)|Space|Enter|Escape|Tab|ShiftLeft|Backspace)$/, key = (k) => { if (!KEYS.test(k)) throw new Error('phím sai: ' + k); return k; };
const run = async (s) => { for (let n = Math.round(num(s, 0, 60) * 60); n > 0; n -= 30) { await page.evaluate((k) => __step(k, 1), Math.min(30, n)); await nap(15); } };
const finger = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
const ACT = {
  async moi([w, h, t]) { await close?.(); touch = !!t; ({ page, errors, close } = await open(browser, site.url, { width: num(w, 300, 1920), height: num(h, 300, 1920), touch })); cdp = await page.context().newCDPSession(page); for (let i = 0; i < 40; i++) { await nap(250); await run(0.25); } },
  async doi(s) { await run(s); },
  async ro(p) { at = pt(p); await page.mouse.move(...at); await run(0.05); },
  async bam(p) { at = pt(p); if (touch) { await finger('touchStart', at); await run(0.08); await finger('touchEnd'); } else { await page.mouse.move(...at); await run(0.05); await page.mouse.down(); await run(0.08); await page.mouse.up(); } await nap(150); await run(0.25); },
  async nhan(p) { at = pt(p); if (touch) await finger('touchStart', at); else { await page.mouse.move(...at); await page.mouse.down(); } await run(0.1); },
  async keo(p) { const a = at, b = pt(p); for (let i = 1; i <= 8; i++) { at = [a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8]; if (touch) await finger('touchMove', at); else await page.mouse.move(...at); await run(0.04); } await run(0.3); },
  async tha() { if (touch) await finger('touchEnd'); else await page.mouse.up(); await nap(80); await run(0.2); },
  async lan(d) { await page.mouse.wheel(0, num(d, -2000, 2000)); await nap(80); await run(0.1); },
  async phim([keys, s]) { const k = [].concat(keys).map(key); for (const x of k) await page.keyboard.down(x); await run(s ?? 0.08); for (const x of k) await page.keyboard.up(x); await run(0.02); },
};
while (Date.now() < end) {
  let c; try { git('fetch', '-q', '--depth', '1', 'origin', 'choi-thu'); c = JSON.parse(git('show', 'FETCH_HEAD:lenh.json')); } catch (e) { console.log(String(e).slice(0, 200)); }
  if (!c || !(c.so > done)) { await nap(2000); continue; }
  if (c.het) break;
  done = c.so; rmSync('ra', { recursive: true, force: true }); mkdirSync('ra'); const log = []; let n = 0;
  const shot = async () => { const f = String(++n).padStart(2, '0') + '.jpg'; await nap(40); await page.evaluate(() => __step(1)); for (let k = 0; ; k++) try { writeFileSync('ra/' + f, await page.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled', timeout: 8000 })); return f; } catch (e) { if (k === 3) throw e; } };
  for (const b of c.buoc.slice(0, 80)) {
    const [k] = Object.keys(b), e = { ...b };
    try { if (!Object.hasOwn(ACT, k)) throw new Error('lệnh lạ'); await ACT[k](b[k]); e.at = at; if (b.anh !== 0) e.f = await shot(); } catch (x) { e.loi = String(x.message).slice(0, 200); log.push(e); break; }
    log.push(e);
  }
  writeFileSync('ra/log.json', JSON.stringify({ so: done, log, errors: errors.splice(0).slice(0, 20) }));
  const env = { ...process.env, GIT_INDEX_FILE: process.cwd() + '/.git/anh.index' }, g = (...a) => execFileSync('git', a, { env, encoding: 'utf8' }).trim();
  rmSync('.git/anh.index', { force: true }); g('add', '-f', 'ra'); const tree = g('write-tree');
  const who = ['-c', 'user.name=github-actions', '-c', 'user.email=github-actions@users.noreply.github.com'];
  git('push', '-qf', 'origin', `${g(...who, 'commit-tree', tree, '-m', 'Ảnh lệnh ' + done)}:refs/heads/choi-thu-anh`); console.log('xong lệnh', done, n, 'ảnh');
}
await browser.close(); site.close();
