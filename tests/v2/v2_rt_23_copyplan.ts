// Object.assign / spread / rest by copy plans (rt/tsn2_copyprops.h): the same pair of classes is copied by slots the second
// time. Everything that must not take a plan: setters on the target's prototypes, getters on the source, read-only and frozen
// targets, symbols, __proto__, prototypes changed between two copies; growth into the overflow array.
function assign(t: any, s: any): any { return Object.assign(t, s); }
const out: string[] = [];
for (let i = 0; i < 5; i++) {
  const stored = { title: "t" + i, tag: "g" + i };
  const r = assign({ id: i, score: i * 2, terms: ["a"], queryTerms: ["b"], match: {} }, stored);
  out.push(JSON.stringify(r) + " " + Object.keys(r).length);
}
console.log(out.join("\n"));
// a target that already has some of the keys, and many keys (overflow)
const big: any = {};
for (let i = 0; i < 40; i++) big["k" + i] = i;
for (let r = 0; r < 3; r++) {
  const t = assign({ k3: "x", a: 1 }, big);
  console.log(Object.keys(t).length, t.k3, t.a, t.k39, Object.keys(t).slice(0, 4).join());
  const u = assign(assign({}, { p: 1, q: 2, r: 3, s: 4 }), { t: 5, u: 6, v: 7, w: 8, x: 9 });
  console.log(JSON.stringify(u));
}
// setters on the target's class prototype: [[Set]] runs them
class Box { _v = 0; seen: string[] = []; set v(x: number) { this.seen.push("set" + x); this._v = x; } get v() { return this._v; } }
for (let r = 0; r < 3; r++) { const b = assign(new Box(), { v: r + 10, w: r }); console.log(b.v, b.seen.join(), b.w, Object.keys(b).join()); }
// a getter on the source runs each time
let calls = 0;
for (let r = 0; r < 3; r++) { const src = { a: 1, get b() { calls++; return calls; } }; console.log(JSON.stringify(assign({}, src)), calls); }
// read-only and frozen targets
for (let r = 0; r < 3; r++) {
  const ro = Object.defineProperty({ z: 0 } as any, "a", { value: 1, writable: false, enumerable: true });
  try { assign(ro, { a: 2 }); console.log("no throw"); } catch (e: any) { console.log("ro", e instanceof TypeError); }
  try { assign(Object.freeze({ a: 1 }), { b: 2 }); console.log("no throw"); } catch (e: any) { console.log("frozen", e instanceof TypeError); }
}
// symbols, non-enumerable keys, __proto__ as an own data key
const sym = Symbol("s");
for (let r = 0; r < 3; r++) {
  const s1: any = { a: r, [sym]: "sym" + r };
  Object.defineProperty(s1, "hidden", { value: 1, enumerable: false });
  const t = assign({}, s1);
  console.log(t.a, t[sym], "hidden" in t);
  const pj = JSON.parse('{"__proto__": {"polluted": 1}, "x": 2}');
  const t2 = assign({}, pj);
  console.log(t2.x, t2.polluted, Object.keys(t2).join());
}
// a setter added to a prototype between two copies of the same pair
class P { }
const proto = P.prototype as any;
const log: string[] = [];
for (let r = 0; r < 4; r++) {
  if (r === 2) Object.defineProperty(proto, "m", { set(x: number) { log.push("m=" + x); }, configurable: true });
  const t = assign(new P(), { m: r, n: r });
  console.log(Object.keys(t).join(), log.join());
}
// spread and rest
for (let r = 0; r < 3; r++) {
  const a = { x: r, y: r + 1, z: r + 2 };
  const b = { ...a, y: 100 };
  const c = { w: 0, ...a };
  const { x, ...rest } = a;
  console.log(JSON.stringify(b), JSON.stringify(c), x, JSON.stringify(rest), Object.keys({ ...big }).length);
}
