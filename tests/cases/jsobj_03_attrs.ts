// J2 (docs/jsobj-attr-api.md): property attributes on dynamic objects — defineProperty with writable / enumerable / configurable
// false, accessors (own and inherited), getOwnPropertyDescriptor, freeze / seal / preventExtensions and their tests, the strict-mode
// TypeErrors, enumeration skipping non-enumerable keys.
export {}; // an ES module: strict code, so failed writes throw (in a CommonJS file they would be ignored)
function tryIt(label: string, f: () => void): void {
  try {
    f();
    console.log(label, "ok");
  } catch (e) {
    console.log(label, (e as Error).name, (e as Error).message);
  }
}
const o: any = JSON.parse('{"a":1,"b":2}');
Object.defineProperty(o, "hidden", { value: 42, enumerable: false, writable: true, configurable: true });
console.log(o.hidden, Object.keys(o).join(","), JSON.stringify(o));
const ks: string[] = [];
for (const k in o) ks.push(k);
console.log(ks.join(","), "hidden" in o, Object.hasOwn(o, "hidden"));
Object.defineProperty(o, "ro", { value: "fixed", enumerable: true });
console.log(o.ro, Object.keys(o).join(","));
tryIt("write ro", () => { o.ro = "changed"; });
console.log(o.ro);
tryIt("delete ro", () => { delete o.ro; });
tryIt("redefine ro", () => { Object.defineProperty(o, "ro", { value: "again" }); });
tryIt("same value ok", () => { Object.defineProperty(o, "ro", { value: "fixed" }); });
const d1 = Object.getOwnPropertyDescriptor(o, "ro");
console.log(d1 !== undefined && d1.writable, d1 !== undefined && d1.enumerable, d1 !== undefined && d1.configurable);
const d2 = Object.getOwnPropertyDescriptor(o, "hidden");
console.log(d2 !== undefined && d2.writable, d2 !== undefined && d2.enumerable, d2 !== undefined && d2.configurable);
// accessors
let backing = 10;
const acc: any = {};
Object.defineProperty(acc, "v", { get: () => backing * 2, set: (x: number) => { backing = x; }, enumerable: true, configurable: true });
console.log(acc.v);
acc.v = 7;
console.log(acc.v, backing, JSON.stringify(acc), Object.keys(acc).join(","));
Object.defineProperty(acc, "only", { get: () => "g" });
console.log(acc.only);
tryIt("set getter-only", () => { acc.only = 1; });
// the same read site over objects with and without the accessor
const sites: any[] = [{ v: 1 }, acc, { v: 3 }];
for (const s of sites) console.log(s.v);
// inherited accessor
const proto: any = {};
let hits = 0;
Object.defineProperty(proto, "lazy", { get: () => { hits++; return "computed"; }, configurable: true });
const child: any = Object.create(proto);
console.log(child.lazy, child.lazy, hits);
// inherited read-only key blocks the assignment
const rp: any = {};
Object.defineProperty(rp, "k", { value: 1, writable: false });
const rc: any = Object.create(rp);
tryIt("write inherited ro", () => { rc.k = 2; });
console.log(rc.k, Object.hasOwn(rc, "k"));
// freeze / seal / preventExtensions
const f: any = JSON.parse('{"x":1,"y":{"z":2}}');
console.log(Object.isFrozen(f), Object.isSealed(f), Object.isExtensible(f));
Object.freeze(f);
console.log(Object.isFrozen(f), Object.isSealed(f), Object.isExtensible(f));
tryIt("write frozen", () => { f.x = 5; });
tryIt("add frozen", () => { f.w = 5; });
tryIt("delete frozen", () => { delete f.x; });
f.y.z = 3;
console.log(f.x, f.w, f.y.z, JSON.stringify(f));
const s: any = { p: 1 };
Object.seal(s);
s.p = 2;
tryIt("add sealed", () => { s.q = 1; });
console.log(s.p, s.q, Object.isSealed(s), Object.isFrozen(s));
const pe: any = { m: 1 };
Object.preventExtensions(pe);
tryIt("add non-extensible", () => { pe.n = 1; });
delete pe.m;
console.log(pe.m, Object.keys(pe).length, Object.isExtensible(pe), Object.isFrozen(pe));
tryIt("define non-extensible", () => { Object.defineProperty(pe, "z", { value: 1 }); });
// a dynamic descriptor object
const desc: any = JSON.parse('{"value":"dyn","enumerable":false}');
const t: any = { a: 1 };
Object.defineProperty(t, "fromDyn", desc);
console.log(t.fromDyn, Object.keys(t).join(","));
tryIt("bad descriptor", () => { Object.defineProperty(t, "bad", 5 as any); });
// making a key non-enumerable after the fact, then enumerable again
const r: any = { a: 1, b: 2, c: 3 };
Object.defineProperty(r, "b", { enumerable: false });
console.log(Object.keys(r).join(","), JSON.stringify(r), r.b);
Object.defineProperty(r, "b", { enumerable: true });
console.log(Object.keys(r).join(","));
