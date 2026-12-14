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

// Read the same two shapes through one site. Their keys have different overflow
// indices. Reuse the site with an absent key that becomes inherited, then a getter.
function wide(count: number, k: number): any {
  const o: any = {};
  for (let i = 0; i < count; i++) o["x" + i] = i;
  o.target = k;
  return o;
}
const holder: any = {};
const inherited = Object.create(holder);
const left = wide(22, 61), right = wide(27, 62);
const pair: any[] = [left, right];
function readTarget(o: any) { return o.target; }
for (let i = 0; i < 10; i++) {
  if (i === 2) left.target = 63;
  if (i === 3) pair[0] = inherited;
  if (i === 4) pair[1] = { target: 64 };
  if (i === 6) holder.target = 65;
  if (i === 8) Object.defineProperty(holder, "target", { get() { return 66; } });
  console.log(pair.map(readTarget).join(","));
}

// The first two receivers move to entries 3 and 2 as the row fills. Keep one
// inherited key and one overflow slot there, then invalidate the prototype.
const parent4: any = { target: 71 };
const four: any[] = [Object.create(parent4), wide(31, 72), { target: 73 }, { pad: 0, target: 74 }];
function readFour(items: any[]) {
  let text = "";
  for (const item of items) text += (item.target ?? "-") + ",";
  return text;
}
for (let i = 0; i < 6; i++) {
  if (i === 1) four[1].target = 75;
  if (i === 2) delete parent4.target;
  if (i === 3) Object.defineProperty(parent4, "target", { get() { return 76; } });
  if (i === 4) four.push({ pad: 0, extra: 0, target: 77 });
  console.log(readFour(four));
}
