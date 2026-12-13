// w-v2v1 (lru-cache's #moveToTail → #connect): a contract method's calls of private methods on its own `this` go past the
// callee's entry check (the caller's check covers the callee's layout). Instances with other layouts (a subclass that adds
// fields, an object that gained a property), a `this` that is no instance (brand check: TypeError) and a private method that
// throws must behave as in Node.
class List {
  #next: number[];
  #prev: number[];
  #head = 0;
  #tail = 0;
  #moves = 0;
  constructor(n: number) {
    this.#next = new Array(n).fill(0);
    this.#prev = new Array(n).fill(0);
  }
  #connect(p: number, n: number): void {
    this.#prev[n] = p;
    this.#next[p] = n;
  }
  #check(i: number): number {
    if (i < 0) throw new RangeError("bad index " + i);
    return i;
  }
  moveToTail(i: number): void {
    if (i !== this.#tail) {
      this.#moves++;
      if (i === this.#head) this.#head = this.#next[i];
      else this.#connect(this.#prev[i], this.#next[i]);
      this.#connect(this.#tail, this.#check(i));
      this.#tail = i;
    }
  }
  poke(i: number): void {
    this.#connect(i, this.#check(i));
  }
  sum(): number {
    let s = this.#moves * 1000 + this.#head * 100 + this.#tail;
    for (let i = 0; i < this.#next.length; i++) s = (s * 31 + this.#next[i] * 7 + this.#prev[i]) | 0;
    return s;
  }
}
class Wide extends List {
  extra = 5;
  more = "x";
}

function run(l: List, n: number): number {
  for (let k = 0; k < n; k++) l.moveToTail((k * 7) % 10);
  return l.sum();
}
console.log(run(new List(10), 1000));
console.log(run(new Wide(10), 1000));
const g = new List(10);
(g as any).added = 1;
console.log(run(g, 500));
try {
  List.prototype.poke.call({}, 3);
} catch (e) {
  console.log((e as Error).constructor.name);
}
try {
  new List(4).moveToTail(-1);
} catch (e) {
  console.log((e as Error).message);
}
