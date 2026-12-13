// Read-only parameter summaries, more forms (predict_ro.rs; docs/design-v2-ir.md §3.5): a function that returns its
// parameter (or a constant) gives the caller its own argument back; a by-value captured variable read only; a parameter
// reached through `p = p === undefined ? {} : p`; `o == null`; a key the literal lacks (read from Object.prototype);
// Object.assign / spread of literals; BigInt(). Every value must be what Node prints; the cases that make the
// summaries wrong (a getter on Object.prototype for a lacking key, a write through the returned value) must still work.
export {};
const out: string[] = [];

class V { constructor(public n: number) {} twice(): number { return this.n * 2; } }

// returns its parameter or a constant
function check<T>(x: T, label: string): T {
  if (x == null) throw new Error(label + ' missing');
  return x;
}
function maybe<T>(x: T, ok: boolean): T | undefined {
  if (!ok) return undefined;
  return x;
}
const opts: { v: V; k: number }[] = [];
for (let i = 0; i < 7; i++) opts.push({ v: new V(i), k: i });
let sum = 0;
for (const o of opts) {
  const c = check(o, 'o');
  sum += c.v.twice() + c.k;
  const m = maybe(o, o.k % 2 === 0);
  if (m) m.k += 100; // a write through the returned value is a write to the argument
}
out.push(String(sum), opts.map((o) => o.k).join(','));
out.push(String(maybe({ q: 1 }, false)), JSON.stringify(maybe({ q: 2 }, true)));

// a lacking key reads Object.prototype; options objects of several shapes
function field(order: number, o: { bits?: number; le?: boolean; name?: string } = {}) {
  let bits = 8;
  let le = false;
  if (o != null && typeof o === 'object') {
    if (typeof o.bits === 'number') bits = o.bits;
    if (typeof o.le === 'boolean') le = o.le;
  }
  return `${order}:${bits}:${le}:${o.name ?? '-'}`;
}
const shapes = [field(1), field(2, {}), field(3, { bits: 16 }), field(4, { le: true }), field(5, { name: 'x' }), field(6, { bits: 4, le: true, name: 'y' }), field(7, {})];
out.push(shapes.join(' '));

// captured by value, read only
function makeReader(cfg: { a: number; b: V }) {
  return (x: number) => cfg.a * x + cfg.b.twice();
}
const readers = [1, 2, 3, 4, 5, 6].map((a) => makeReader({ a, b: new V(a + 1) }));
out.push(readers.map((r, i) => r(i)).join(','));

// Object.assign and spread of literals
const base = { p: 1, q: new V(3) };
const merged = Object.assign({}, base, { r: 'x' });
const spread = { ...base, s: true };
merged.q.n = 10; // the same V object
out.push(JSON.stringify(merged), JSON.stringify(spread), String(spread.q.twice()), String(Object.keys(merged).length));
const frozen = Object.freeze(Object.assign({}, { w: 5 }));
out.push(String(Object.isFrozen(frozen)), String(frozen.w));

// BigInt()
const bigs = [BigInt(7), BigInt('0x10'), BigInt(1) << 70n];
out.push(bigs.map((b) => b.toString()).join(','), typeof BigInt(3));

// a getter on Object.prototype for a key the literals lack: it runs, with the literal as `this`
let seenThis: unknown = null;
Object.defineProperty(Object.prototype, 'name', {
  get() { seenThis = this; return 'proto'; },
  configurable: true,
});
const lit = { bits: 2 };
out.push(field(8, lit), String(seenThis === lit));
delete (Object.prototype as any).name;
out.push(field(9, { bits: 3 }));

console.log(out.join('\n'));
