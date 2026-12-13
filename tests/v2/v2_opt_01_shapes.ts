export {};
// hidden-class predictions: proven slots (sealed literal sites), guards (unsealed / polymorphic / maybe-undefined receivers)
type P = { x: number; y: number };
function mk(x: number, y: number): P {
  return { x, y };
}
function len2(p: P): number {
  return p.x * p.x + p.y * p.y;
}
let s = 0;
for (let i = 0; i < 100; i++) s += len2(mk(i, i + 1));
console.log(s);
// two shapes with the key at different slots
const a = { x: 1, y: 2 };
const b = { y: 3, x: 4 };
const both = [a, b, a, b];
let t = 0;
for (let i = 0; i < both.length; i++) t += both[i].x * 10 + both[i].y;
console.log(t);
// a site that gains a key later: its objects change class (guards miss, generic path)
function grow(n: number): any {
  const o: any = { k: n };
  if (n % 2 === 0) o.extra = n * 2;
  return o;
}
let u = 0;
for (let i = 0; i < 10; i++) {
  const g = grow(i);
  u += g.k + (g.extra === undefined ? 0 : g.extra);
}
console.log(u);
// a computed key after named ones
let pk = "r";
pk = "p";
const d: any = { p: 1, q: 2, [pk]: 3 };
console.log(d.p, d.q, d);
// more than four shapes at one access
const many: any[] = [{ v: 1 }, { a: 0, v: 2 }, { b: 0, c: 0, v: 3 }, { v: 4, z: 1 }, { e: 1, f: 2, g: 3, v: 5 }, { w: 0, v: 6 }];
let m = 0;
for (let i = 0; i < many.length; i++) m += many[i].v;
console.log(m);
// receiver that may be undefined: read guarded
const maybe: (P | undefined)[] = [mk(1, 2), undefined];
const first: any = maybe[0];
console.log(first.x, maybe.length, maybe[1]);
// writes through proven slots, objects escaping into arrays and back
const pts: P[] = [];
for (let i = 0; i < 5; i++) pts.push(mk(i, -i));
for (let i = 0; i < pts.length; i++) pts[i].x += 100;
console.log(pts.map((p) => p.x + p.y).join(","));
// methods with this
const counter = {
  n: 0,
  inc(by: number) {
    this.n += by;
    return this.n;
  },
};
for (let i = 0; i < 4; i++) counter.inc(i);
console.log(counter.n, counter.inc(10));
// a property not on the literal reads undefined; prototype members are not own
const lit: any = { only: 1 };
console.log(lit.other, typeof lit.only);
