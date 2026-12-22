// Character creator options. An avatar is plain data, saved on this device (later: per account).
export const AVATAR_OPTIONS = {
  body: [['nam', 'Dáng nam'], ['nu', 'Dáng nữ']],
  variant: [[0, 'Quần nâu'], [1, 'Quần đen'], [2, 'Quần chàm'], [3, 'Quần trắng'], [4, 'Quần xám'], [5, 'Quần be']],
  height: [['vua', 'Cao vừa'], ['thap', 'Thấp'], ['cao', 'Cao']],
  build: [['vua', 'Người vừa'], ['gay', 'Gầy'], ['tron', 'Tròn trịa']],
  face: [['tron', 'Tròn'], ['trai-xoan', 'Trái xoan'], ['vuong', 'Vuông']],
  eyes: [['tron', 'Mắt tròn'], ['cuoi', 'Mắt cười'], ['dai', 'Mắt dài'], ['mi', 'Mắt mi cong']],
  brows: [['cong', 'Mày cong'], ['thang', 'Mày thẳng'], ['rau', 'Mày rậm']],
  mouth: [['cuoi', 'Cười'], ['chum', 'Chúm chím'], ['ha', 'Há miệng'], ['mim', 'Mím môi']],
  hairStyle: [['ngan', 'Tóc ngắn'], ['bui', 'Búi tóc'], ['bim', 'Hai bím'], ['dai', 'Tóc dài'], ['dinh', 'Đầu đinh']],
  outfit: [['ba-ba', 'Áo bà ba'], ['ao-dai', 'Áo dài'], ['tu-than', 'Áo tứ thân'], ['hoc-tro', 'Học trò'], ['ba-lo', 'Áo ba lỗ']],
  hat: [['la', 'Nón lá'], ['quai-thao', 'Nón quai thao'], ['khan', 'Khăn rằn'], ['coi', 'Nón cối'], ['none', 'Không đội']],
  blush: [[true, 'Má hồng'], [false, 'Không má hồng']],
};
export const AVATAR_COLORS = {
  skin: [0xffe3cc, 0xffd2a8, 0xf0b98a, 0xc98d5e, 0x9a6a44],
  hair: [0x1d1612, 0x3b2a1e, 0x6b4423, 0x8a3b2a, 0xb07a3a, 0xe0c070, 0xdddddd],
  shirt: [0xeb4b3d, 0x2f80ed, 0x3fae4f, 0xffd54a, 0xff8fb1, 0x8e5aa8, 0xf2f2f2, 0x2b2b3a],
  lips: [0x8a2f2f, 0xd9364a, 0xff6b8a, 0xc2185b],
};

export const DEFAULT_AVATAR = {
  name: 'Bạn', body: 'nam', variant: 0, height: 'vua', build: 'vua', face: 'tron', eyes: 'tron', brows: 'cong', mouth: 'cuoi', hairStyle: 'ngan', outfit: 'ba-ba', hat: 'la', blush: true,
  skin: 0xffd2a8, hair: 0x3b2a1e, shirt: 0xeb4b3d, lips: 0x8a2f2f,
};

// Keep only known values so a broken or old save never breaks the game.
export function normalizeAvatar(a = {}) {
  const out = { ...DEFAULT_AVATAR };
  for (const [k, opts] of Object.entries(AVATAR_OPTIONS)) if (opts.some(([v]) => v === a[k])) out[k] = a[k];
  for (const k of Object.keys(AVATAR_COLORS)) if (Number.isInteger(a[k]) && a[k] >= 0 && a[k] <= 0xffffff) out[k] = a[k];
  if (typeof a.name === 'string' && a.name.trim()) out.name = a.name.trim().slice(0, 16);
  return out;
}

const KEY = 'langta.avatar';
export function loadAvatar(storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(KEY); return raw ? normalizeAvatar(JSON.parse(raw)) : null; } catch { return null; }
}
export function saveAvatar(a, storage = globalThis.localStorage) {
  storage?.setItem(KEY, JSON.stringify(normalizeAvatar(a)));
}
