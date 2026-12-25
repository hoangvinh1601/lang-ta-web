// Everything shipped in assets/ is loaded by something: named in the code, or named by a model that is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';

const list = (dir, keep) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && keep(e.name)).map((e) => join(e.parentPath, e.name));

test('no file is shipped that nothing loads', () => {
  const files = list('assets', (f) => !/licen[sc]e|\.(md|txt)$/i.test(f)), code = list('src', (f) => /\.(js|css)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  const parts = (f) => { // the pictures and data a model brings along
    const b = readFileSync(f), j = f.endsWith('.glb') ? JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) : f.endsWith('.gltf') ? JSON.parse(b.toString()) : {};
    return [...(j.images || []), ...(j.buffers || [])].filter((x) => x.uri && !x.uri.startsWith('data:')).map((x) => join(dirname(f), x.uri));
  };
  const used = new Set(files.filter((f) => code.includes(basename(f, extname(f)))));
  for (const f of used) for (const p of parts(f)) if (files.includes(p)) used.add(p); // a Set grows while it is read
  assert.deepEqual(files.filter((f) => !used.has(f)), []);
});
