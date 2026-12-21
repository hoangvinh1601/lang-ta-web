// Settings: music and sound volume, graphics quality, credits, version, and wiping this device's save.
// Kept in localStorage 'langta.settings'; quality applies the next time a 3D scene is built.
import { setVolumes } from './sound.js';

const KEY = 'langta.settings', VERSION = '0.2.0';
export const settings = { music: 0.35, sfx: 0.5, quality: 'cao', ...JSON.parse(localStorage.getItem(KEY) || '{}') };
const keep = () => localStorage.setItem(KEY, JSON.stringify(settings));
setVolumes(settings.music, settings.sfx);

// Errors: keep the last few so a player can send them with a bug report.
const errors = [];
const note = (msg) => { errors.push(`${new Date().toISOString()} ${msg}`.slice(0, 300)); errors.splice(0, errors.length - 5); };
addEventListener('error', (e) => note(`${e.message} @ ${e.filename?.split('/').pop()}:${e.lineno}`));
addEventListener('unhandledrejection', (e) => note(`promise: ${e.reason?.message || e.reason}`));
const report = () => [`Làng Ta ${VERSION}`, navigator.userAgent, `đồ họa: ${settings.quality}`, ...errors].join('\n');
const ISSUE = 'https://github.com/hoangvinh1601/lang-ta-web/issues/new';

// Low quality: one pixel per CSS pixel and no shadows, for weak phones.
export const pixelRatio = () => (settings.quality === 'thap' ? 1 : Math.min(devicePixelRatio, 2));
export const shadows = () => settings.quality !== 'thap';

export function openSettings(box) {
  const pct = (v) => Math.round(v * 100);
  box.innerHTML = `<h3>Cài đặt</h3>
    <label class="row item">Nhạc nền <input type="range" min="0" max="100" value="${pct(settings.music)}" data-k="music"></label>
    <label class="row item">Âm thanh <input type="range" min="0" max="100" value="${pct(settings.sfx)}" data-k="sfx"></label>
    <label class="row item">Đồ họa <select data-k="quality"><option value="cao">Cao</option><option value="thap">Thấp (máy yếu)</option></select></label>
    <p class="hint-small">Đồ họa đổi khi vào lại làng hoặc tải lại trang.</p>
    <details><summary>Ghi công và giấy phép</summary><p class="hint-small">Mô hình: Kenney, Quaternius, KayKit (CC0), Polygon World Vietnam. Nhạc: Pixabay (Pixabay Content License). Âm thanh: Kenney RPG Audio (CC0). Chi tiết trong docs/ASSETS.md.</p></details>
    <p class="hint-small">Làng Ta bản ${VERSION}. Dữ liệu chơi chỉ lưu trên máy này, không gửi đi đâu.</p>
    <h3>Báo lỗi</h3>
    <textarea data-bug rows="3" placeholder="Bạn gặp lỗi gì? Đang làm gì thì bị?"></textarea>
    <div class="row"><button data-copy>Chép thông tin lỗi</button><button data-send>Gửi lên GitHub</button></div>
    <p class="hint-small">Thông tin gửi kèm: phiên bản, trình duyệt, ${errors.length} lỗi gần nhất. Không có tên hay dữ liệu chơi của bạn.</p>
    <div class="row"><button data-wipe>Xoá dữ liệu trên máy này</button><button class="big" data-close>Đóng</button></div>`;
  box.querySelector('select').value = settings.quality;
  box.oninput = (e) => {
    const k = e.target.dataset.k; if (!k) return;
    settings[k] = k === 'quality' ? e.target.value : e.target.value / 100;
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
