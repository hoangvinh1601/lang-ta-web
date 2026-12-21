// Writes the village (props, nature, roads, river, villagers) as JSON for the Godot build,
// so both builds walk the same map: node tools/export-village.mjs ../lang-ta-godot/assets/data/village.json
import { writeFileSync } from 'node:fs';
import { PROPS, NATURE, ROADS, RIVER, RADIUS, NPCS, SPAWN } from '../src/game/village.js';
const out = process.argv[2] || 'village.json';
writeFileSync(out, JSON.stringify({ RADIUS, SPAWN, RIVER, ROADS, PROPS, NATURE: NATURE.map(({ kind, x, z, rot, scale, r }) => ({ kind, x, z, rot, scale, r })),
  NPCS: NPCS.map(({ id, name, look, move }) => ({ id, name, look, move })) }));
console.log('wrote', out);
