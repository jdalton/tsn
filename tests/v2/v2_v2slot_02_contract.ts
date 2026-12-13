// entry contracts (src/predict_contract.rs, on by default; TSN_V2_CONTRACT=off): class fields at fixed slots, CHA calls
class Vec2 {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  len2(): number {
    return this.x * this.x + this.y * this.y;
  }
  add(o: Vec2): Vec2 {
    return new Vec2(this.x + o.x, this.y + o.y);
  }
  scale(k: number): this {
    this.x *= k;
    this.y *= k;
    return this;
  }
  norm(): number {
    return Math.sqrt(this.len2());
  }
}
class Vec3 extends Vec2 {
  z = 0;
  len2(): number {
    return super.len2() + this.z * this.z;
  }
  sum(): number {
    return this.x + this.y + this.z;
  }
}
class Counter {
  n = 0;
  log: string[] = [];
  step(): void {
    this.n++;
    if (this.n % 3 === 0) this.note("three");
  }
  note(s: string): void {
    this.log.push(s + this.n);
  }
  run(k: number): number {
    for (let i = 0; i < k; i++) this.step();
    return this.n;
  }
}
const vs: Vec2[] = [new Vec2(3, 4), new Vec3(1, 2), new Vec2(0.5, 0.25)];
(globalThis as any).keep = vs; // escapes: every method's `this` is unknown to the solver
let acc = 0;
for (let r = 0; r < 1000; r++) for (const v of vs) acc += v.norm();
console.log(acc.toFixed(6));
const v3 = new Vec3(1, 1);
v3.z = 2;
// (in a loop: only functions a loop may run get contracts, predict_hot.rs)
for (let r = 0; r < 3; r++) console.log(v3.sum(), v3.len2(), v3.scale(2).sum(), vs[r].len2(), vs[r].add(v3).len2());
const extra: any = new Vec2(1, 2);
extra.label = "extra"; // a key after the fields: the layout prefix still holds
for (let r = 0; r < 2; r++) console.log(extra.norm().toFixed(4), extra.add(new Vec2(1, 1)).len2());
const c = new Counter();
(globalThis as any).c = c;
console.log(c.run(10), c.log.join(","));
// private fields and methods (lru-cache's shape): brands and #fields at their slots
class Lru {
  #max: number;
  #size = 0;
  #keys: string[] = [];
  #vals = new Map<string, number>();
  constructor(max: number) {
    this.#max = max;
  }
  #evict(): void {
    const k = this.#keys.shift()!;
    this.#vals.delete(k);
    this.#size--;
  }
  set(k: string, v: number): this {
    if (!this.#vals.has(k)) {
      if (this.#size === this.#max) this.#evict();
      this.#keys.push(k);
      this.#size++;
    }
    this.#vals.set(k, v);
    return this;
  }
  get size(): number {
    return this.#size;
  }
  sum(): number {
    let s = 0;
    for (const k of this.#keys) s += this.#vals.get(k)!;
    return s;
  }
}
const lru = new Lru(3);
(globalThis as any).lru = lru;
for (let i = 0; i < 10; i++) lru.set("k" + (i % 5), i);
console.log(lru.size, lru.sum());
