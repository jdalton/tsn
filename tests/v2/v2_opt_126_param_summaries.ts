// Read-only parameters across direct calls (predict_ro.rs): a literal passed to a parameter whose function only reads
// it (named or computed keys, typeof / === tests, Array.isArray, Object.hasOwn, or passing it on to such a parameter,
// recursion included) stays out of the parameter when the parameter is unknown (an escaped function, or more literals
// than the k-limit keeps): what it holds escapes, the literal does not. Values read back, written after, and through
// every path must be Node's.
export {};
const out: string[] = [];

function isObj(v: unknown): boolean { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function has(o: Record<string, unknown>, k: string): boolean { return Object.hasOwn(o, k); }
function kind(o: Record<string, unknown>, k: string): string { return has(o, k) ? typeof o[k] : 'none'; }
function check(o: Record<string, unknown>, fields: string[], depth: number): string {
  if (!isObj(o)) return 'not an object';
  let s = '';
  for (const f of fields) s += f + ':' + kind(o, f) + ' ';
  return depth > 0 ? s + check(o, fields, depth - 1) : s;
}

// many literal sites through the same helper (past the k-limit)
const a = { x: 1, f(n: number) { return n + 1; } };
const b = { x: 'two', f(n: number) { return n * 2; } };
const c = { y: [1, 2], f(n: number) { return n - 3; } };
const d = { x: 4n, f(n: number) { return n; } };
const e = { z: null, f(n: number) { return -n; } };
const f6 = { x: undefined, f(n: number) { return n * n; } };
for (const o of [a, b, c, d, e, f6]) out.push(check(o as Record<string, unknown>, ['x', 'f', 'q'], 1));
let t = 0;
for (let i = 0; i < 1000; i++) t = a.f(b.f(c.f(d.f(e.f(f6.f(i & 7)))))) + t % 1000;
out.push(String(t));
out.push(check([] as unknown as Record<string, unknown>, ['x'], 0), check(null as unknown as Record<string, unknown>, ['x'], 0));

// an escaped function (stored where unknown code reaches it) with read-only parameters
const registry: Record<string, unknown> = {};
(globalThis as Record<string, unknown>)['__reg'] = registry;
registry.check = check;
const lit = { x: 10, f: (n: number) => n + 10 };
out.push(String((registry.check as typeof check)(lit, ['x', 'f'], 0)), String(lit.f(lit.x)));
// values stored after the reads are still seen
(lit as Record<string, unknown>).g = { deep: 5 };
out.push(kind(lit, 'g'), String(((lit as Record<string, unknown>).g as { deep: number }).deep));

// a getter on Object.prototype: computed reads of a literal may run it with the literal as receiver
let seen: unknown = null;
Object.defineProperty(Object.prototype, 'spy', { get() { seen = this; return 1; }, configurable: true });
const m = { w: 3 };
out.push(kind(m, 'spy'), String(m.w), String((m as Record<string, unknown>)['spy']), String(seen === m));
(seen as { w: number }).w = 9;
out.push(String(m.w));
delete (Object.prototype as Record<string, unknown>).spy;
console.log(out.join('\n'));
