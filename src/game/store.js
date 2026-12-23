// What this device remembers, all of it: the one place that reads, writes and wipes it. A browser may refuse (all
// cookies blocked, a private window, a full disk); then things are remembered until the page closes.
const NAME = 'langta.', here = new Map();
const box = (f) => { try { return f(globalThis.localStorage); } catch { return null; } };

export const read = (key) => (here.has(key) ? here.get(key) : box((s) => JSON.parse(s.getItem(NAME + key))));
export function write(key, value) { here.set(key, value); box((s) => s.setItem(NAME + key, JSON.stringify(value))); }
export function wipe() { here.clear(); box((s) => { for (const k of Object.keys(s)) if (k.startsWith(NAME)) s.removeItem(k); }); }

// For cleaning what was read: a save can be old, half written or edited by hand.
export const known = (table, key) => Object.hasOwn(table, key);
export const whole = (v, most = 1e9) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
export const entries = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : []);
