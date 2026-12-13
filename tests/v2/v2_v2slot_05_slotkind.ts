// Write-side slot kinds (rt/tsn2_kind.h): the declared `number` fields of instances built by NewInst live in a kinded
// hidden class whose reads need no check; every store keeps the kind, and a store of another kind through a generic path
// takes the object out of the kinded class. Everything prints what Node prints.
class P {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  norm(): number {
    return this.x * this.x + this.y * this.y;
  }
  shift(d: number): void {
    this.x += d;
    this.y -= d;
  }
}
function total(ps: P[]): number {
  let t = 0;
  for (const p of ps) t += p.x - p.y;
  return t;
}
const ps: P[] = [];
for (let i = 0; i < 50; i++) ps.push(new P(i, i / 2));
console.log(total(ps), ps[3].norm());
for (const p of ps) p.shift(0.5);
console.log(total(ps));

// generic stores of numbers keep the class
Reflect.set(ps[1], "x", 7);
Object.assign(ps[2], { y: 9 });
const k = ["x", "y"][Number("0")];
(ps[4] as any)[k] = 2.5;
console.log(total(ps), ps[1].x, ps[2].y, ps[4].x);

// generic stores of other kinds: the object leaves the kinded class (read back untyped)
const q: any = ps[5];
Reflect.set(q, "x", "five");
const r: any = ps[6];
r[["y"][0]] = null;
const t: any = ps[7];
Object.assign(t, JSON.parse('{"x": "seven", "y": [7]}'));
console.log(typeof q.x, q.x, r.y, t.x, t.y[0], Object.keys(t).join(","));

// the others keep their numbers; a frozen one keeps its values
Object.freeze(ps[8]);
let s = 0;
for (let i = 8; i < 50; i++) s += ps[i].x + ps[i].y;
console.log(s, Object.isFrozen(ps[8]), ps[8].norm());

// a subclass-free class written only by its methods
class Acc {
  n = 0;
  sum = 0;
  add(v: number): this {
    this.n++;
    this.sum += v;
    return this;
  }
  mean(): number {
    return this.n === 0 ? 0 : this.sum / this.n;
  }
}
const a = new Acc();
for (let i = 1; i <= 10; i++) a.add(i * 1.5);
console.log(a.n, a.sum, a.mean());
const b: any = new Acc();
b.add(1).add(2);
b.sum = "3";
console.log(b.n, b.sum, typeof b.sum);
