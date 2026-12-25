// Settings: music and sound volume, graphics quality, credits, version, and wiping this device's save.
// Sharpness follows the quality at once; shadows and smooth edges are settled when the page opens.
import { setVolumes } from './sound.js';
import { read, write, wipe } from '../game/store.js';

const VERSION = document.querySelector('meta[name=ban]')?.content || 'đang làm'; // tools/publish.py writes which build this is
// A broken or hand-edited save falls back to the defaults, or the whole page would not start.
function load() {
  const s = read('settings');
  const volume = (v, usual) => (v >= 0 && v <= 1 ? Number(v) : usual);
  return { music: volume(s?.music, 0.35), sfx: volume(s?.sfx, 0.5), quality: s?.quality === 'thap' ? 'thap' : 'cao' };
}
export const settings = load();
setVolumes(settings.music, settings.sfx);

// Errors: keep the last few so a player can send them with a bug report.
const errors = [];
const note = (msg) => { errors.push(`${new Date().toISOString()} ${msg}`.slice(0, 300)); errors.splice(0, errors.length - 5); };
addEventListener('error', (e) => note(`${e.message} @ ${e.filename?.split('/').pop()}:${e.lineno}`));
addEventListener('unhandledrejection', (e) => note(`promise: ${e.reason?.message || e.reason}`));
const report = () => [`Làng Ta ${VERSION}`, navigator.userAgent, `đồ họa: ${settings.quality}`, ...errors].join('\n');
const ISSUE = 'https://github.com/hoangvinh1601/lang-ta-web/issues/new';

// How much to draw follows the guard's level (src/guard.js), which starts light and rises only while frames stay smooth.
// Đồ họa "Thấp" keeps it at level 1: fewer pixels and no shadows, for weak phones.
const guard = globalThis.langtaGuard || { level: 3 };
export const level = () => (settings.quality === 'thap' ? Math.min(1, guard.level) : guard.level);
// A pixel of ours for each one of the screen, from the level everybody starts at: a smaller picture made larger is soft all over, so a
// slow machine first sees plants and people less far (village3d.js) and only at the last level draws fewer pixels.
const PIXELS = [1.2e6, 2.1e6, 2.1e6, 3.0e6], LOST = 0.6e6; // the most pixels a frame may have at each level, whatever the screen; LOST: after the browser took the graphics away
export const edges = !guard.light; // smooth edges take memory on the graphics card: not on a machine that ran out of it. Settled when the page opens
export function pixelRatio(w = innerWidth, h = innerHeight) {
  const all = Math.min(devicePixelRatio, level() > 2 ? 3 : 2), r = Math.sqrt((guard.light ? LOST : PIXELS[level()]) / Math.max(1, w * h));
  return r > all * 0.9 ? all : r; // nearly all of them is the worst bargain: as soft as far fewer, and hardly quicker
}
export const shadows = () => settings.quality !== 'thap' && guard.level > 0;

export function openSettings(box) {
  const pct = (v) => Math.round(v * 100);
  box.innerHTML = `<h3>Cài đặt</h3>
    <label class="row item">Nhạc nền <input type="range" min="0" max="100" value="${pct(settings.music)}" data-k="music"></label>
    <label class="row item">Âm thanh <input type="range" min="0" max="100" value="${pct(settings.sfx)}" data-k="sfx"></label>
    <label class="row item">Đồ họa <select data-k="quality"><option value="cao">Cao</option><option value="thap">Thấp (máy yếu)</option></select></label>
    <p class="hint-small">Độ nét đổi ngay, bóng đổ đổi khi tải lại trang.</p>
    <details><summary>Ghi công và giấy phép</summary><p class="hint-small">Mô hình: nhà cửa, cây cối và dân làng tự làm; trâu và chó của Quaternius (CC0). Nhạc: Pixabay (Pixabay Content License). Âm thanh: Kenney RPG Audio (CC0). Chữ: Nunito (OFL). Chi tiết trong docs/ASSETS.md.</p></details>
    <p class="hint-small">Làng Ta bản ${VERSION}. Dữ liệu chơi chỉ lưu trên máy này, không gửi đi đâu.</p>
    <h3>Báo lỗi</h3>
    <textarea data-bug rows="3" placeholder="Bạn gặp lỗi gì? Đang làm gì thì bị?"></textarea>
    <div class="row"><button data-copy>Chép thông tin lỗi</button><button data-send>Gửi lên GitHub</button></div>
    <p class="hint-small">Báo lỗi trên GitHub thì ai cũng đọc được, đừng ghi tên thật hay số điện thoại. Gửi kèm: phiên bản, trình duyệt, ${errors.length} lỗi gần nhất, không có dữ liệu chơi của bạn.</p>
    <button data-wipe>Xoá dữ liệu trên máy này</button><div class="foot"><button class="big" data-close>Đóng</button></div>`;
  box.querySelector('select').value = guard.light ? 'thap' : settings.quality; // after lost graphics: choosing Cao tries again
  box.oninput = (e) => {
    const k = e.target.dataset.k; if (!k) return;
    settings[k] = k === 'quality' ? e.target.value : e.target.value / 100;
    if (k === 'quality' && e.target.value === 'cao') guard.reset?.();
    setVolumes(settings.music, settings.sfx); write('settings', settings);
  };
  box.onclick = (e) => {
    if (e.target.dataset.close !== undefined) box.hidden = true;
    const text = () => `${box.querySelector('[data-bug]').value.trim() || '(chưa mô tả)'}\n\n${report()}`;
    if (e.target.dataset.copy !== undefined) navigator.clipboard?.writeText(text()).then(() => { e.target.textContent = 'Đã chép'; });
    if (e.target.dataset.send !== undefined) open(`${ISSUE}?title=${encodeURIComponent('Báo lỗi: ' + (box.querySelector('[data-bug]').value.trim().slice(0, 60) || 'trong game'))}&body=${encodeURIComponent(text())}`, '_blank', 'noopener');
    if (e.target.dataset.wipe !== undefined && confirm('Xoá nhân vật, xu và đồ đạc trên máy này?')) {
      wipe(); location.reload();
    }
  };
  box.hidden = false;
}
