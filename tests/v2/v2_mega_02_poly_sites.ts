// One read site that sees 2, 4, 6 and many receiver classes (the 4-entry site cache, REPORT-v2mega), own and inherited
// keys, absent keys, getters, and a prototype that changes while the site is warm.
class P { k = 1; get g() { return this.k * 10; } m() { return "P"; } }
class Q extends P { q = 2; m() { return "Q"; } }
class R extends Q { r = 3; }
const shapes: any[] = [
  { k: 1 }, { a: 0, k: 2 }, { b: 0, c: 0, k: 3 }, { k: 4, z: 9 }, new P(), new Q(), new R(),
  Object.create({ k: 8 }), { get k() { return 9; } }, { d: 1, e: 2, f: 3, g: 4, k: 10 },
];
function readK(o: any) { return o.k; }
function readZ(o: any) { return o.z; }
function callM(o: any) { return typeof o.m === "function" ? o.m() : "-"; }
for (const n of [2, 4, 6, shapes.length]) {
  let s = 0, z = 0, m = "";
  for (let r = 0; r < 50; r++) for (let i = 0; i < n; i++) { s += readK(shapes[i]); z += readZ(shapes[i]) ?? 0; if (r === 0) m += callM(shapes[i]); }
  console.log(n, s, z, m);
}
// a run of one class, then another (the cache refills on each miss)
let t = 0;
for (let i = 0; i < 6; i++) for (let j = 0; j < 30; j++) t += readK(shapes[(i * 3) % shapes.length]);
console.log(t);
// the prototype changes while the sites are warm
(P.prototype as any).m = function () { return "P2"; };
(Q.prototype as any).k2 = 5;
console.log(shapes.map(callM).join(","), shapes.map((o) => o.k2 ?? "_").join(","));
delete (Q.prototype as any).m;
console.log(shapes.map(callM).join(","), new R().g, new Q().g);
Object.defineProperty(P.prototype, "k", { get() { return 77; }, configurable: true });
console.log(readK(Object.create(P.prototype)), readK(new P()), shapes.map(readK).join(","));
