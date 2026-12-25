// What a villager wears: which pieces of assets/models/rig/chibi.glb a look puts together, and the colour of
// each piece's slot. Plain data, so the tests check it without a screen; the Godot build has the same tables.
const PANTS = [0x6b4226, 0x33302f, 0x2f4a78, 0xf2ead8, 0x8a8f98, 0xb89464]; // the creator's trousers ('variant')
// Your own look in the shirt of the side you play on, whatever you wear.
export const inTeam = (look, colour) => ({ ...look, shirt: colour, team: true });
export const isFemale = (l) => l.body ? l.body === 'nu' : ['ao-dai', 'tu-than'].includes(l.outfit) || ['bim', 'dai', 'bui'].includes(l.hairStyle);
export const takesOff = (l) => !isFemale(l) && !['ao-dai', 'tu-than'].includes(l.outfit); // the shirt, before a swim: never one of the women's long ones, whoever wears it

const OUTFIT = { // clothes, trousers (men / women), and the skin that shows
  'ba-ba': ['ao-ba-ba', 'quan-xan', 'quan-dai', 'tay'],
  'ao-dai': ['ao-dai', 'quan-ao-dai', 'quan-ao-dai', 'tay'],
  'tu-than': ['ao-tu-than', 'vay', 'vay', 'tay', 'nguc'],
  'hoc-tro': ['ao-hoc-tro', 'quan-dai', 'quan-dai', 'canh-tay'],
  'ba-lo': ['ao-ba-lo', 'quan-dui', 'quan-dui', 'than'],
};
const HAT = { la: 'non-la', 'quai-thao': 'non-quai-thao', khan: 'khan', coi: 'non-coi' };

// under a wound scarf a short cut lies flat: its tuft would stand out of the top
const hair = (l, nu) => { const h = l.hairStyle || (nu ? 'bui' : 'ngan'); return h === 'ngan' && l.hat === 'khan' && !l.swim ? 'dinh' : h; };
// l.swim: in the river hat and sandals stay on the bank; men leave the shirt there too and swim in shorts, women swim dressed.
export function pieces(l) {
  const nu = isFemale(l), bare = l.swim && takesOff(l), [top, men, women, ...skin] = OUTFIT[l.outfit] || OUTFIT['ba-ba'];
  return ['dau', ...(bare ? ['than', 'quan-dui'] : [...skin, top, nu ? women : men]), ...(l.swim ? [] : ['dep']), `toc-${hair(l, nu)}`,
    `mat-${l.eyes || (l.old ? 'cuoi' : nu ? 'mi' : 'tron')}`, `may-${l.brows || 'cong'}`, `mieng-${l.mouth || 'cuoi'}`,
    ...(l.blush === false ? [] : ['ma-hong']), ...(l.beard ? ['rau'] : []), ...(HAT[l.hat] && !l.swim ? [HAT[l.hat]] : [])];
}
// What lies on the bank meanwhile: the hat, on the folded shirt
export const left = (l) => ({ hat: HAT[l.hat] || null, shirt: takesOff(l) });

const mix = (a, b, k) => [16, 8, 0].reduce((o, s) => o | Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s, 0);
export function colours(l) {
  const skin = l.skin ?? 0xffcfa6, hair = l.hair ?? 0x3b2a1e, own = l.shirt ?? 0x2f80ed, plain = ['ba-lo', 'hoc-tro'].includes(l.outfit), shirt = plain && !l.team ? 0xfaf7f0 : own;
  const pants = { 'ao-dai': 0xfaf5ea, 'ba-lo': own, 'hoc-tro': 0x27508f, 'tu-than': 0x38303a }[l.outfit] ?? l.pants ?? PANTS[Math.abs(l.variant ?? (isFemale(l) ? 1 : 0)) % PANTS.length];
  return { skin, hair, shirt, trim: mix(shirt, 0x3a1c10, plain ? 0.12 : 0.24), button: 0xfff3d6, pants, pantsTrim: mix(pants, 0x1a1008, 0.2), shoe: 0x8a5a34,
    straw: 0xf3d58a, strawTrim: 0xdcb05a, strawIn: 0xc99a4c, coi: 0x6b8e3a, scarf: l.scarf ?? 0xf2efe6, red: 0xdc3227, yem: 0xfbf0dc, sash: 0x4f9e52,
    ink: 0x2a1a14, iris: 0x6b4028, white: 0xffffff, brow: mix(hair, 0x1d1410, 0.35), beard: l.beard || hair, lips: l.lips ?? 0xb8453a, mouth: 0x7a2424, tongue: 0xf0817a, blush: mix(skin, 0xff6f6f, 0.45) };
}
// a longer or a squarer face: the head and what sits on the face, stretched about its middle
export const FACE = { 'trai-xoan': [0.93, 1.04, 0.97], vuong: [1.05, 0.97, 1.02] };
export const ON_HEAD = /^(dau|toc|mat|may|mieng|ma|rau)/;
