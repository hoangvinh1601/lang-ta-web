// Settings: music and sound volume, graphics quality, credits, version, and wiping this device's save.
// Kept in localStorage 'langta.settings'; quality applies the next time a 3D scene is built.
import { setVolumes } from './sound.js';

const KEY = 'langta.settings', VERSION = document.querySelector('meta[name=ban]')?.content || 'đang làm'; // tools/publish.py writes which build this is
// A broken or hand-edited save falls back to the defaults, or the whole page would not start.
function load() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* not JSON */ }
  const volume = (v, usual) => (v >= 0 && v <= 1 ? Number(v) : usual);
  return { music: volume(s?.music, 0.35), sfx: volume(s?.sfx, 0.5), quality: s?.quality === 'thap' ? 'thap' : 'cao' };
}
export const settings = load();
const keep = () => localStorage.setItem(KEY, JSON.stringify(settings));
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
const PIXELS = [0.6e6, 1.0e6, 1.6e6, 3.0e6]; // the most pixels a frame may have at each level, whatever the screen
export const pixelRatio = (w = innerWidth, h = innerHeight) => Math.min(devicePixelRatio, Math.sqrt(PIXELS[level()] / Math.max(1, w * h)));
export const shadows = () => settings.quality !== 'thap' && guard.level > 0;

export function openSettings(box) {
  const pct = (v) => Math.round(v * 100);
  box.innerHTML = `<h3>Cài đặt</h3>
    <label class="row item">Nhạc nền <input type="range" min="0" max="100" value="${pct(settings.music)}" data-k="music"></label>
    <label class="row item">Âm thanh <input type="range" min="0" max="100" value="${pct(settings.sfx)}" data-k="sfx"></label>
    <label class="row item">Đồ họa <select data-k="quality"><option value="cao">Cao</option><option value="thap">Thấp (máy yếu)</option></select></label>
    <p class="hint-small">Đồ họa đổi khi vào lại làng hoặc tải lại trang.</p>
    <details><summary>Ghi công và giấy phép</summary><p class="hint-small">Mô hình: nhà cửa, cây cối và dân làng tự làm; trâu và chó của Quaternius (CC0). Nhạc: Pixabay (Pixabay Content License). Âm thanh: Kenney RPG Audio (CC0). Chi tiết trong docs/ASSETS.md.</p></details>
    <p class="hint-small">Làng Ta bản ${VERSION}. Dữ liệu chơi chỉ lưu trên máy này, không gửi đi đâu.</p>
    <h3>Báo lỗi</h3>
    <textarea data-bug rows="3" placeholder="Bạn gặp lỗi gì? Đang làm gì thì bị?"></textarea>
    <div class="row"><button data-copy>Chép thông tin lỗi</button><button data-send>Gửi lên GitHub</button></div>
    <p class="hint-small">Thông tin gửi kèm: phiên bản, trình duyệt, ${errors.length} lỗi gần nhất. Không có tên hay dữ liệu chơi của bạn.</p>
    <div class="row"><button data-wipe>Xoá dữ liệu trên máy này</button><button class="big" data-close>Đóng</button></div>`;
  box.querySelector('select').value = guard.light ? 'thap' : settings.quality; // after lost graphics: choosing Cao tries again
  box.oninput = (e) => {
    const k = e.target.dataset.k; if (!k) return;
    settings[k] = k === 'quality' ? e.target.value : e.target.value / 100;
    if (k === 'quality' && e.target.value === 'cao') guard.reset?.();
    setVolumes(settings.music, settings.sfx); keep();
  };
  box.onclick = (e) => {
    if (e.target.dataset.close !== undefined) box.hidden = true;
    const text = () => `${box.querySelector('[data-bug]').value.trim() || '(chưa mô tả)'}\n\n${report()}`;
    if (e.target.dataset.copy !== undefined) navigator.clipboard?.writeText(text()).then(() => { e.target.textContent = 'Đã chép'; });
    if (e.target.dataset.send !== undefined) open(`${ISSUE}?title=${encodeURIComponent('Báo lỗi: ' + (box.querySelector('[data-bug]').value.trim().slice(0, 60) || 'trong game'))}&body=${encodeURIComponent(text())}`, '_blank', 'noopener');
    if (e.target.dataset.wipe !== undefined && confirm('Xoá nhân vật, xu và đồ đạc trên máy này?')) {
      Object.keys(localStorage).filter((k) => k.startsWith('langta.')).forEach((k) => localStorage.removeItem(k));
      location.reload();
    }
  };
  box.hidden = false;
}
