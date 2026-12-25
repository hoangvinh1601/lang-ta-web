// Every colour of the scenery and the light it stands in, for both builds (tools/export-world.mjs hands them to Godot).
// Rule: what lies beside each other must differ in lightness, not only in hue, or it runs together: turn a picture grey to
// check. From light to dark: borders and sand, grass, earth, the two tones of leaves.
export const GRASS = [0xa3cf56, 0x99c74e, 0xadd65e], EARTH = 0xcf9a62, BORDER = 0xf6e6c0, SAND = 0xf3dfae;
export const WATER = { river: 0x45c3e8, sea: 0x35addd, edge: 0xa5e8ef, foam: 0xffffff };
export const SKY = { top: [0.32, 0.66, 0.98], mid: [0.62, 0.86, 1], low: [0.88, 0.96, 0.97] }; // from overhead down to the horizon, as shown on the screen
export const HAZE = { color: 0xe0f5f7, from: 95, to: 168 }; // only over what is far: everything in the village keeps its own colour
// Light from the sky, from the ground and from the sun, as parts of a colour: together they never pass 1 on the ground, so nothing burns out to a flat patch.
export const LIGHT = { sky: [0.52, 0.55, 0.56], ground: [0.44, 0.42, 0.33], sun: [0.6, 0.545, 0.43] };
// Leaves: each plant in one tone, light or deep, not both within one crown (from afar that made all of them the green of the grass).
const BRIGHT = 0x8fc92f, JADE = 0x239a5e;
export const LEAVES = { 'cay-tron': BRIGHT, 'cay-tron2': JADE, da: 0x2c8f50, xoai: 0x3d9f3f, chuoi: 0x93cc3a, dua: 0x4aa544, cau: 0x4aa544, tre: 0x6db23c, 'tre-xa': 0x5cab4a, 'bui-1': BRIGHT, 'bui-2': JADE, 'bui-3': 0x4fae3c, rao: 0x3a9a50, co: 0x74b23a, mon: 0x34a05a };
