// J1 (docs/design-jsobj.md): ordinary objects as prototypes — Object.create(obj), getPrototypeOf, setPrototypeOf,
// inherited reads, `in`, for-in over inherited enumerable keys, own-only Object.keys / JSON / hasOwnProperty.
const proto: any = { kind: "base", n: 1 };
const o: any = Object.create(proto);
o.name = "x";
console.log(o.kind, o.name, o.n + 1);
console.log(Object.getPrototypeOf(o) === proto, Object.getPrototypeOf(proto) === Object.prototype);
console.log("kind" in o, "nope" in o, "name" in o, Object.keys(o).join(","), JSON.stringify(o));
console.log(Object.hasOwn(o, "kind"), Object.hasOwn(o, "name"));
for (const k in o) console.log("for-in", k);
proto.kind = "changed";
console.log(o.kind);
o.kind = "own";
console.log(o.kind, proto.kind);
delete o.kind;
console.log(o.kind);
const p2: any = { extra: 1 };
Object.setPrototypeOf(o, p2);
console.log(o.extra, o.kind === undefined, Object.getPrototypeOf(o) === p2, o.name);
const a: any = { x: 1 };
const b: any = Object.create(a);
const c: any = Object.create(b);
b.y = 2;
console.log(c.x, c.y, c.z, Object.getPrototypeOf(Object.getPrototypeOf(c)) === a);
const keys: string[] = [];
for (const k in c) keys.push(k);
console.log(keys.join(","));
// the same site reading through objects with different prototypes
const objs: any[] = [Object.create(a), Object.create(b), { x: 9 }, Object.create(p2)];
for (const q of objs) console.log(q.x, q.extra);
a.x = 5;
for (const q of objs) console.log(q.x);
// a shadowing own key is listed once by for-in
const sh: any = Object.create(a);
sh.x = 7;
sh.w = 8;
const ks2: string[] = [];
for (const k in sh) ks2.push(k);
console.log(ks2.join(","), sh.x);
// null prototype: nothing is inherited
const nul: any = Object.create(null);
nul.v = 3;
console.log(nul.v, nul.toString === undefined, Object.getPrototypeOf(nul) === null, "toString" in nul);
Object.setPrototypeOf(nul, a);
console.log(nul.x, nul.v, Object.getPrototypeOf(nul) === a);
// a plain-mode object (deleted key) keeps its prototype
const pl: any = Object.create(b);
pl.t = 1;
pl.u = 2;
delete pl.t;
console.log(pl.x, pl.y, pl.u, pl.t, Object.getPrototypeOf(pl) === b);
Object.setPrototypeOf(pl, p2);
console.log(pl.x, pl.extra, pl.u);
Object.setPrototypeOf(pl, Object.prototype);
console.log(pl.extra, Object.getPrototypeOf(pl) === Object.prototype);
// cycles are refused like Node
try { Object.setPrototypeOf(a, c); } catch (e: any) { console.log(e instanceof TypeError, e.message); }
console.log(c.x);
