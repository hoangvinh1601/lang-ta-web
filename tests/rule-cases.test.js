import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cases } from '../tools/rule-cases.mjs';

test('the rules still give the answers the Godot build is held to (after a change of rules: node tools/rule-cases.mjs)', () => {
  assert.deepEqual(cases(), JSON.parse(readFileSync(new URL('./rule-cases.json', import.meta.url))));
});
