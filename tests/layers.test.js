import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';

// Rules know nothing of the screen, the picture knows nothing of the buttons: each layer may only use the ones before it.
const ORDER = { core: 1, games: 1, game: 2, net: 3, render: 4, ui: 5 };
// Known debts from before this rule. The list may only get shorter: move settings (quality, volume) out of ui/ to clear it.
const DEBTS = ['render/interior3d.js > ui/settings.js', 'render/models.js > ui/settings.js', 'render/preview3d.js > ui/settings.js', 'render/village3d.js > ui/sound.js'];

test('each layer only uses the layers before it', () => {
  const found = [];
  for (const layer of Object.keys(ORDER)) for (const f of readdirSync(`src/${layer}`).filter((n) => n.endsWith('.js'))) {
    for (const [, to] of readFileSync(`src/${layer}/${f}`, 'utf8').matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) {
      const at = normalize(join(layer, to)), other = at.split('/')[0];
      if (ORDER[other] > ORDER[layer]) found.push(`${layer}/${f} > ${at}`);
    }
  }
  assert.deepEqual(found.filter((x) => !DEBTS.includes(x)), [], 'a layer reaches forward');
  assert.deepEqual(DEBTS.filter((x) => !found.includes(x)), [], 'debt paid: take it off the list');
});
