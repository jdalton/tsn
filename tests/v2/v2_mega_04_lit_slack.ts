// Literal slack (REPORT-v2mega round 2): object literals whose objects gain keys afterwards switch to a class with spare
// inline slots; objects made before keep theirs. Reads through the same sites see both, keys in insertion order, the
// generic literal path, a literal that never grows, one that grows twice, accessors / non-plain literals left alone.
type DS = { value: unknown; typed?: boolean; issues?: string[]; extra?: number; more?: number };
function mk(v: unknown): DS { return { value: v }; }
function run(d: DS, i: number): DS {
  if (typeof d.value === "number") d.typed = true;
  else (d.issues ??= []).push("not a number: " + String(d.value));
  if (i % 5 === 0) d.extra = i;
  if (i % 15 === 0) d.more = -i;
  return d;
}
const kept: DS[] = [];
let sum = 0, n = 0;
for (let i = 0; i < 300; i++) {
  const d = run(mk(i % 7 === 0 ? "s" + i : i), i);
  if (i % 37 === 0) kept.push(d);
  sum += (d.typed ? 1 : 0) + (d.issues?.length ?? 0) + (d.extra ?? 0) + (d.more ?? 0);
  n += Object.keys(d).length;
}
console.log(sum, n);
// objects made before and after the growth, read by one site
for (const d of kept) console.log(JSON.stringify(d), Object.keys(d).join("|"), d.value, d.typed, d.issues?.[0], d.extra, d.more);
// a schema-like literal with many keys that gets one more
function schema(t: string) {
  const s: any = { kind: "schema", type: t, reference: schema, expects: t, async: false, message: undefined, run(x: unknown) { return typeof x === this.type; } };
  s["~standard"] = { version: 1, vendor: "x", validate: (v: unknown) => s.run(v) };
  return s;
}
const ss = [schema("string"), schema("number"), schema("boolean")];
let ok = 0;
for (let i = 0; i < 200; i++) for (const s of ss) if (s["~standard"].validate(i % 3 === 0 ? i : "x" + i) || s.run(true)) ok++;
console.log(ok, Object.keys(ss[0]).join(","), ss.map((s) => s.type + s.expects + s.kind).join(";"));
// delete and re-add, freeze, defineProperty on grown objects
const a = mk(1), b = mk(2);
(a as any).typed = false; (b as any).typed = true; (b as any).issues = ["x"];
delete (a as any).value; (a as any).value = 9;
Object.freeze(b);
Object.defineProperty(a, "hidden", { value: 1, enumerable: false });
console.log(JSON.stringify(a), JSON.stringify(b), Object.isFrozen(b), (a as any).hidden, Object.getOwnPropertyNames(a).join(","));
// literals that never grow, and a literal with an accessor (not a plain literal class)
let t = 0;
for (let i = 0; i < 100; i++) { const p = { x: i, y: 2 * i }; t += p.x + p.y; const g = { get v() { return i; }, w: 1 }; (g as any).z = 3; t += g.v + (g as any).z; }
console.log(t);
// one literal that grows twice (more keys than the first slack)
const wide: any[] = [];
for (let i = 0; i < 50; i++) { const o: any = { a: i }; o.b = 1; o.c = 2; o.d = 3; o.e = 4; o.f = 5; o.g = 6; wide.push(o); }
console.log(wide.reduce((s, o) => s + o.a + o.b + o.c + o.d + o.e + o.f + o.g, 0), Object.keys(wide[0]).join(""), Object.keys(wide[49]).join(""));
// spread copies and Object.assign of grown objects
const c = { ...kept[1] }, e = Object.assign({}, kept[2], { typed: "no" });
console.log(JSON.stringify(c), JSON.stringify(e));
