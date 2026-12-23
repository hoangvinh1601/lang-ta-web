// Character creator: pick face, eyes, brows, mouth, hair, makeup, outfit, hat and colours.
import { AVATAR_OPTIONS, AVATAR_COLORS, normalizeAvatar } from '../game/avatar.js';
import { createPreview } from '../render/preview3d.js';

const TABS = [
  ['Dáng người', ['body', 'height', 'build'], ['skin']],
  ['Khuôn mặt', ['face', 'eyes', 'brows', 'mouth'], []],
  ['Tóc', ['hairStyle'], ['hair']],
  ['Trang điểm', ['blush'], ['lips']],
  ['Trang phục', ['outfit', 'variant', 'hat'], ['shirt']],
];
const COLOR_LABEL = { skin: 'Màu da', hair: 'Màu tóc', lips: 'Màu môi', shirt: 'Màu áo' };

export function createCreator(root, onDone) {
  const tabs = root.querySelector('.tabs'), body = root.querySelector('.choices'), nameIn = root.querySelector('input');
  let av = null, tab = 0, preview = null;

  function render() {
    tabs.innerHTML = '';
    TABS.forEach(([label], i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.setAttribute('aria-pressed', String(i === tab)); b.onclick = () => { tab = i; render(); };
      tabs.append(b);
    });
    body.innerHTML = '';
    const [, keys, colors] = TABS[tab];
    for (const k of keys) {
      const row = document.createElement('div'); row.className = 'seg';
      for (const [v, label] of AVATAR_OPTIONS[k]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
        b.setAttribute('aria-pressed', String(av[k] === v));
        b.onclick = () => set(k, v);
        row.append(b);
      }
      body.append(row);
    }
    for (const k of colors) {
      const row = document.createElement('div'); row.className = 'swatches';
      row.append(Object.assign(document.createElement('span'), { textContent: COLOR_LABEL[k] }));
      for (const c of AVATAR_COLORS[k]) {
        const b = document.createElement('button'); b.type = 'button';
        b.style.background = `#${c.toString(16).padStart(6, '0')}`;
        b.setAttribute('aria-label', `${COLOR_LABEL[k]} ${c.toString(16)}`);
        b.setAttribute('aria-pressed', String(av[k] === c));
        b.onclick = () => set(k, c);
        row.append(b);
      }
      body.append(row);
    }
  }

  function set(k, v) { av = normalizeAvatar({ ...av, [k]: v }); preview.show(av); render(); }

  nameIn.oninput = () => { av = normalizeAvatar({ ...av, name: nameIn.value }); };
  root.querySelector('.done').onclick = () => { preview.dispose(); preview = null; onDone(av); };

  return {
    open(current) {
      av = normalizeAvatar(current); nameIn.value = av.name; tab = 0; render();
      const old = root.querySelector('canvas'), canvas = old.cloneNode(); old.replaceWith(canvas); // a canvas whose picture was given back cannot draw again
      preview = createPreview(canvas); preview.show(av);
    },
  };
}
