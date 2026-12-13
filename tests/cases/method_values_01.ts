class Counter {
  n = 0;
  inc(by: number): number { this.n += by; return this.n; }
}
const c = new Counter();
const f = c.inc.bind(c);
console.log(f(2), f(3));
const g: (by: number) => number = c.inc.bind(c);
console.log(g(1));
const arr = [1, 2, 3];
type Cipher = { encrypt(data: string): string; decrypt(data: string): string };
function mk(key: number): Cipher {
  return {
    encrypt(data: string): string { return data + key; },
    decrypt: (data: string): string => data.slice(0, -1),
  };
}
const ci = mk(7);
console.log(ci.encrypt("ab"), ci.decrypt("ab7"));
class Shape { area(): number { return 0; } name(): string { return "shape"; } }
class Sq extends Shape { side: number; constructor(s: number) { super(); this.side = s; } area(): number { return this.side * this.side; } }
const shapes: Shape[] = [new Shape(), new Sq(3)];
const fs: (() => number)[] = shapes.map((s) => s.area.bind(s));
console.log(fs.map((f) => f()).join(","));
const sq = new Sq(4);
const getArea: () => number = sq.area.bind(sq);
const nm = sq.name;
console.log(getArea(), typeof nm);
