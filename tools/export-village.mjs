// Writes the village (props, nature, roads, river, villagers) and village life (items, crops, shop, spots,
// daily goals) as JSON for the Godot build, so both builds walk the same map and play by the same numbers:
// node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json
import { writeFileSync } from 'node:fs';
import { PROPS, NATURE, ROADS, RIVER, RADIUS, LAND, NPCS, SPAWN, COLLIDERS, WALLED, WALL_GAP, FLOOR_Y, STEPS, TALK_RANGE, SPOTS, SPOT_NAME, SPOT_RANGE } from '../src/game/village.js';
import { ITEMS, CROPS, SHOP, OAQ_SET, DECOR_SLOTS, SET_XU, WIN_XU } from '../src/game/life.js';
import { GOALS, GOAL_XU } from '../src/game/daily.js';
import { WORK, FRUIT_TREES, CLIMB_RANGE, CATCH_ZONE, HOUSES, DOOR_RANGE, VERSES, RENT, BUILD, BUILD_SECONDS, QUIZ_XU } from '../src/game/jobs.js';
import { SAY } from '../src/net/session.js';
import { SOLIDS, YARD, VIEW, ROOM, ANGLES } from '../src/game/camera.js';
const out = process.argv[2] || 'village.json';
writeFileSync(out, JSON.stringify({
  RADIUS, LAND, SPAWN, RIVER, ROADS, PROPS, WALLED, WALL_GAP,
  COLLIDERS: COLLIDERS.map(({ kind, x, z, r, thin }) => ({ kind, x: +x.toFixed(3), z: +z.toFixed(3), r: +r.toFixed(3), ...(thin ? { thin: true } : {}) })), NATURE: NATURE.map(({ kind, x, z, rot, scale, r }) => ({ kind, x, z, rot, scale, r })),
  FLOOR_Y, STEPS, TALK_RANGE,
  CAMERA: { SOLIDS: SOLIDS.map((S) => JSON.parse(JSON.stringify(S, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)))), YARD, VIEW, ROOM, ANGLES }, // what the camera minds, what grows on each plot, the views it chooses from
  NPCS, // every field (dogChase, fishing, kite, bicycle...): the Godot build picks each villager's moves from them
  ITEMS, CROPS, SHOP, SPOTS, SPOT_NAME, SPOT_RANGE, OAQ_SET, GOALS, DECOR_SLOTS, SET_XU, WIN_XU, GOAL_XU, QUIZ_XU,
  WORK, FRUIT_TREES, CLIMB_RANGE, CATCH_ZONE, HOUSES, DOOR_RANGE, VERSES, RENT, BUILD, BUILD_SECONDS,
  SAY, // what a player reads when a server says no
}));
console.log('wrote', out);
