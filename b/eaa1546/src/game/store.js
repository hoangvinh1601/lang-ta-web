// What this device remembers, all of it: the one place that reads, writes and wipes it. A browser may refuse (all
// cookies blocked, a private window, a full disk); then things are remembered until the page closes.
// Another window may have played on since: nothing is written over what this page has not seen, and guard.js opens the page
// again when its turn comes back.
const NAME = 'langta.', here = new Map(), seen = new Map(); // what this page wrote; what it last found or left on the device
const box = (f) => { try { return f(globalThis.localStorage); } catch { return null; } };
const old = () => !!box((s) => [...seen].some(([key, text]) => s.getItem(NAME + key) !== text));
if (globalThis.langtaGuard) langtaGuard.old = old;

const find = (key) => box((s) => { const text = s.getItem(NAME + key); seen.set(key, text); return text; });

export function read(key) { try { return JSON.parse(here.get(key) ?? find(key)); } catch { return null; } }
export function write(key, value) {
  const text = JSON.stringify(value); here.set(key, text);
  if (!old()) box((s) => { s.setItem(NAME + key, text); seen.set(key, text); });
}
export function wipe() { here.clear(); seen.clear(); box((s) => { for (const k of Object.keys(s)) if (k.startsWith(NAME)) s.removeItem(k); }); }

// For cleaning what was read: a save can be old, half written or edited by hand.
export const known = (table, key) => Object.hasOwn(table, key);
export const whole = (v, most = 1e9) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
export const entries = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : []);
