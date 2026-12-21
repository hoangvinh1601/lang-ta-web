// Writes the village (props, nature, roads, river, villagers) and village life (items, crops, shop, spots,
// daily goals) as JSON for the Godot build, so both builds walk the same map and play by the same numbers:
// node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json
import { writeFileSync } from 'node:fs';
import { PROPS, NATURE, ROADS, RIVER, RADIUS, NPCS, SPAWN, COLLIDERS, WALLED, WALL_GAP } from '../src/game/village.js';
import { ITEMS, CROPS, SHOP, SPOTS, SPOT_NAME, SPOT_RANGE, OAQ_SET } from '../src/game/life.js';
import { GOALS } from '../src/game/daily.js';
import { WORK, FRUIT_TREES, CLIMB_RANGE, CATCH_ZONE, HOUSES, DOOR_RANGE, VERSES, RENT, BUILD, BUILD_SECONDS } from '../src/game/jobs.js';
import { DECOR_SLOTS } from '../src/game/life.js';
const out = process.argv[2] || 'village.json';
writeFileSync(out, JSON.stringify({
  RADIUS, SPAWN, RIVER, ROADS, PROPS, WALLED, WALL_GAP,
  COLLIDERS: COLLIDERS.map(({ kind, x, z, r, thin }) => ({ kind, x: +x.toFixed(3), z: +z.toFixed(3), r: +r.toFixed(3), ...(thin ? { thin: true } : {}) })), NATURE: NATURE.map(({ kind, x, z, rot, scale, r }) => ({ kind, x, z, rot, scale, r })),
  NPCS: NPCS.map(({ id, name, look, move, game, lines, shop, activity, wait, singing }) => ({ id, name, look, move, game, lines, shop, activity, wait, singing })),
  ITEMS, CROPS, SHOP, SPOTS, SPOT_NAME, SPOT_RANGE, OAQ_SET, GOALS, DECOR_SLOTS,
  WORK, FRUIT_TREES, CLIMB_RANGE, CATCH_ZONE, HOUSES, DOOR_RANGE, VERSES, RENT, BUILD, BUILD_SECONDS,
}));
console.log('wrote', out);
