// Writes the village (props, nature, roads, river, villagers) and village life (items, crops, shop, spots,
// daily goals) as JSON for the Godot build, so both builds walk the same map and play by the same numbers:
// node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json
import { writeFileSync } from 'node:fs';
import { PROPS, NATURE, ROADS, RIVER, RADIUS, LAND, NPCS, SPAWN, COLLIDERS, WALLED, WALL_GAP, FLOORS, FOOT, settle, TALK_RANGE, SPOTS, SPOT_NAME, SPOT_RANGE, GREEN, SPEED, SPRINT, JUMP, SOIL, PATCHES, TREES, LOA, ANNOUNCEMENTS } from '../src/game/village.js';
import { around } from '../src/game/arena.js';
import { ITEMS, CROPS, SHOP, OAQ_SET, DECOR_SLOTS, SLOT_AT, SET_XU, WIN_XU } from '../src/game/life.js';
import { GOALS, GOAL_XU } from '../src/game/daily.js';
import { WORK, FRUIT_TREES, CLIMB_RANGE, CATCH_ZONE, HOUSES, DOOR_RANGE, VERSES, RENT, BUILD, BUILD_SECONDS, QUIZ_XU } from '../src/game/jobs.js';
import { SAY } from '../src/net/session.js';
import { ACTS, TUFT } from '../src/game/acts.js';
import { SOLIDS, YARD, VIEW, ROOM, ANGLES, raise } from '../src/game/camera.js';
import { ANSWERS, TALK, THINGS, USES, ANIMALS, PRINT, KIND_OF } from '../src/game/react.js';
import { STANDS, INWAY, START, REACH, CHEERS, fansFor, fieldStands } from '../src/game/yard.js';
const out = process.argv[2] || 'village.json';
const neat = (S) => JSON.parse(JSON.stringify(S, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v))), solid = ({ kind, x, z, r, thin, of }) => ({ kind, x: +x.toFixed(3), z: +z.toFixed(3), r: +r.toFixed(3), ...(thin ? { thin: true } : {}), ...(of >= 0 ? { of } : {}) });
const all = {
  RADIUS, LAND, SPAWN, RIVER, ROADS, PROPS, WALLED, WALL_GAP,
  COLLIDERS: COLLIDERS.map(solid), NATURE: NATURE.map(({ kind, x, z, rot, scale, r }) => ({ kind, x, z, rot, scale, r })),
  FLOORS, ACTS, TUFT, SLOT_AT, FOOT, TALK_RANGE,
  CAMERA: { SOLIDS: SOLIDS.map(neat), YARD, VIEW, ROOM, ANGLES }, // what the camera minds, what grows on each plot, the views it chooses from
  NPCS, // every field (dogChase, fishing, kite, bicycle...): the Godot build picks each villager's moves from them
  ITEMS, CROPS, SHOP, SPOTS, SPOT_NAME, SPOT_RANGE, OAQ_SET, GOALS, DECOR_SLOTS, SET_XU, WIN_XU, GOAL_XU, QUIZ_XU,
  SPEED, SPRINT, JUMP, SOIL, PATCHES: PATCHES.map(neat), TREES: TREES.map(neat), // the ground, the water, what grows, and what you can climb
  REACT: { ANSWERS, TALK, THINGS, USES, ANIMALS, PRINT, KIND_OF }, // who and what answers to what you do
  PLAYGROUND: neat({ STANDS: { ...STANDS, caro: fieldStands(15) }, INWAY, START, REACH, CHEERS, FANS: Object.fromEntries([...Object.keys(STANDS), 'caro'].map((g) => [g, fansFor(g)])) }), // the people round a game, and you among them
  WORK, FRUIT_TREES, CLIMB_RANGE, CATCH_ZONE, HOUSES, DOOR_RANGE, VERSES, RENT, BUILD, BUILD_SECONDS,
  GREEN, YARD: [['hoi-lang', 0, 0, 0, 1], ...neat(around(15))], // where in the village the games are played; what stands round the Caro field
  LOA, ANNOUNCEMENTS, // the loudspeaker and what it says
  SAY, // what a player reads when a server says no
}, text = JSON.stringify(all);
// what your own house adds once it stands: walls to bump into, solids for the camera
const P = PROPS.find((p) => p.kind === 'build-plot'), [c, k] = [COLLIDERS, SOLIDS].map((l) => new Set(l)); settle(P); raise(P);
writeFileSync(out, `${text.slice(0, -1)},"HOME":${JSON.stringify({ COLLIDERS: COLLIDERS.filter((o) => !c.has(o)).map(solid), SOLIDS: SOLIDS.filter((o) => !k.has(o)).map(neat) })}}`);
console.log('wrote', out);
