// Writes the village (props, nature, roads, river, villagers) and village life (items, crops, shop, spots,
// daily goals) as JSON for the Godot build, so both builds walk the same map and play by the same numbers:
// node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json
import { writeFileSync } from 'node:fs';
import { PROPS, NATURE, ROADS, RIVER, RADIUS, NPCS, SPAWN } from '../src/game/village.js';
import { ITEMS, CROPS, SHOP, SPOTS, SPOT_NAME, SPOT_RANGE, OAQ_SET } from '../src/game/life.js';
import { GOALS } from '../src/game/daily.js';
const out = process.argv[2] || 'village.json';
writeFileSync(out, JSON.stringify({
  RADIUS, SPAWN, RIVER, ROADS, PROPS, NATURE: NATURE.map(({ kind, x, z, rot, scale, r }) => ({ kind, x, z, rot, scale, r })),
  NPCS: NPCS.map(({ id, name, look, move, game, lines, shop, activity, wait }) => ({ id, name, look, move, game, lines, shop, activity, wait })),
  ITEMS, CROPS, SHOP, SPOTS, SPOT_NAME, SPOT_RANGE, OAQ_SET, GOALS,
}));
console.log('wrote', out);
