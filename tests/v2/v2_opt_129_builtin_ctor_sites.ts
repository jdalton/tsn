// Objects of built-in constructors as sites of the solve (docs/design-v2-ir.md §3.5, predict_bctor.rs): `new WeakMap()` /
// `new WeakSet()` (keys never come out: set / get / has / delete make no key escape), `new Array(n)` / `Array(...)`
// (elements = the arguments unless one number), and `x instanceof C` for a function of the program (runs no code).
// Every value must be what Node prints; the escaping cases (a map handed to unknown code, a method read as a value,
// a class with its own Symbol.hasInstance, a derived class) take the generic paths.
export {};
const out: string[] = [];

class P {
  constructor(public x: number, public y: number) {}
  add(o: P): P { return new P(this.x + o.x, this.y + o.y); }
}
class Q extends P {}
function F(this: any, v: number) { this.v = v; }
class H { static [Symbol.hasInstance](x: unknown) { return typeof x === 'number'; } }

// WeakMap: values come back, keys stay
const sizes = new WeakMap<object, number>();
const tables = new WeakMap<P, P[]>();
const pts: P[] = [];
for (let i = 0; i < 6; i++) pts.push(new P(i, i * 2));
for (const p of pts) {
  if (p.x % 2 === 0) sizes.set(p, p.x * 10);
  let t = tables.get(p);
  if (!t) { t = [p, p.add(p)]; tables.set(p, t); }
}
out.push(pts.map((p) => `${sizes.get(p) ?? '-'}/${sizes.has(p)}/${tables.get(p)!.length}`).join(' '));
out.push(String(sizes.delete(pts[0])), String(sizes.has(pts[0])), String(sizes.get(pts[0])));
const back = tables.get(pts[3])!;
back[1].x = 99; // a stored value is the same object
out.push(String(tables.get(pts[3])![1].x), String(sizes.set(pts[1], 7) === sizes));
// a method read as a value, called with the map as `this`
const getter = sizes.get;
out.push(String(getter.call(sizes, pts[2])));

// WeakSet
const seen = new WeakSet<object>();
for (const p of pts) if (p.y > 4) seen.add(p);
out.push(pts.map((p) => (seen.has(p) ? 'y' : 'n')).join(''), String(seen.delete(pts[5])), String(seen.has(pts[5])), String(seen.add(pts[0]) === seen));

// a map handed to code the solver does not follow
const shared = new WeakMap<object, { n: number }>();
const k1 = {}; const v1 = { n: 1 };
shared.set(k1, v1);
(globalThis as any).__shared = shared;
(globalThis as any).__sneak = [(k: object) => {
  const g = (globalThis as any).__shared;
  g.get(k).n += 41;
  g.set(k, { n: -1, m: 2 });
}];
((globalThis as any).__sneak[0])(k1);
out.push(String(v1.n), JSON.stringify(shared.get(k1)));

// new Array(n), Array(...)
const holes = new Array(4);
out.push(String(holes.length), String(holes[2]), String(1 in holes));
for (let i = 0; i < 4; i++) holes[i] = new P(i, -i);
out.push(holes.map((p: P) => p.add(p).y).join(','));
const one = new Array('a');
const two = new Array(3, 4);
const call = Array(2);
const call2 = Array<unknown>(pts[0], 5);
out.push(JSON.stringify(one), JSON.stringify(two), String(call.length), String(call[0]), String((call2[0] as P).x), String(call2[1]));
let threw = '';
try { new Array(-1); } catch (e) { threw = (e as Error).constructor.name; }
out.push(threw);

// instanceof
const q = new Q(1, 2);
const f = new (F as any)(5);
const bound = (F as any).bind(null);
out.push(String(pts[0] instanceof P), String(q instanceof P), String(q instanceof Q), String(pts[0] instanceof Q));
out.push(String(f instanceof (F as any)), String(f instanceof bound), String({} instanceof P), String((3 as unknown) instanceof P));
out.push(String((3 as unknown) instanceof H), String(pts[1] instanceof H));
try { (pts[0] as any) instanceof (3 as any); } catch (e) { out.push((e as Error).constructor.name); }
console.log(out.join('\n'));
