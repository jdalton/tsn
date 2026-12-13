export {};
// o.#m(...) of a private method: the call goes straight to the class's closure after the brand check
class Counter {
  #n = 0;
  #step: number;
  constructor(step: number) { this.#step = step; }
  #add(k: number): number { this.#n += k * this.#step; return this.#n; }
  #sum(...xs: number[]): number { let t = 0; for (const x of xs) t += this.#add(x); return t; }
  get #twice() { return this.#n * 2; }
  static #made = 0;
  static #make(s: number) { Counter.#made++; return new Counter(s); }
  static make(s: number) { return Counter.#make(s); }
  static made() { return Counter.#made; }
  run(): string {
    const f = (k: number) => this.#add(k);
    let r = 0;
    for (let i = 0; i < 1000; i++) r += f(i % 7);
    const xs = [1, 2, 3];
    return r + " " + this.#sum(...xs) + " " + this.#twice;
  }
  poke(o: any): string {
    // (the message of a failed brand check of a method differs from Node: not tested here)
    try { return String(o.#add(1)); } catch (e) { return (e as Error).constructor.name; }
  }
  has(o: any) { return #add in o; }
}
const c = Counter.make(3);
console.log(c.run());
console.log(c.poke({}), c.poke(Counter.make(2)), c.has({}), c.has(c), Counter.made());

// a class evaluated twice: each evaluation's closure sees its own environment
function mk(tag: string) {
  return class {
    #who() { return tag; }
    say(o: any) { try { return o.#who(); } catch (e) { return "brand " + (e as Error).name; } }
  };
}
const A = mk("a"), B = mk("b");
const a = new A(), b = new B();
console.log(a.say(a), b.say(b), a.say(b), b.say(a));

// derived instances carry the base's private methods
class Base { #id() { return "base:" + (this as any).constructor.name; } id() { return this.#id(); } }
class Sub extends Base { constructor() { super(); } }
console.log(new Sub().id(), new Base().id());

// the method's `this` is the receiver, also through call / apply of the extracted function
class P {
  x = 5;
  #g(y: number) { return this.x + y; }
  get() { return this.#g; }
  go(y: number) { return this.#g(y); }
}
const p = new P();
console.log(p.go(1), p.get().call({ x: 10 }, 2), p.get() === new P().get());

// a large private method that calls its callback parameter (callback specialization copies it): `this` stays the receiver
class Big {
  k = 7;
  #walk(xs: number[], f: (x: number) => number): number {
    let t = 0;
    for (let i = 0; i < xs.length; i++) {
      const v = f(xs[i]);
      if (v > 100) t += v - this.k; else if (v > 50) t += v * 2 + this.k; else if (v > 10) t += v + 1; else t -= this.k;
      if (i % 3 === 0) t += this.k * 2; else if (i % 3 === 1) t -= 1; else t += 3;
      if (t % 3 === 1) t += this.k + 3; else if (t % 3 === 2) t -= 3; else t += 1;
      if (t % 4 === 1) t += this.k + 4; else if (t % 4 === 2) t -= 4; else t += 1;
      if (t % 5 === 1) t += this.k + 5; else if (t % 5 === 2) t -= 5; else t += 1;
      if (t % 6 === 1) t += this.k + 6; else if (t % 6 === 2) t -= 6; else t += 1;
      if (t % 7 === 1) t += this.k + 7; else if (t % 7 === 2) t -= 7; else t += 1;
      if (t % 8 === 1) t += this.k + 8; else if (t % 8 === 2) t -= 8; else t += 1;
      if (t % 9 === 1) t += this.k + 9; else if (t % 9 === 2) t -= 9; else t += 1;
      if (t % 10 === 1) t += this.k + 10; else if (t % 10 === 2) t -= 10; else t += 1;
      if (t % 11 === 1) t += this.k + 11; else if (t % 11 === 2) t -= 11; else t += 1;
      if (t % 12 === 1) t += this.k + 12; else if (t % 12 === 2) t -= 12; else t += 1;
      if (t % 13 === 1) t += this.k + 13; else if (t % 13 === 2) t -= 13; else t += 1;
      if (t % 14 === 1) t += this.k + 14; else if (t % 14 === 2) t -= 14; else t += 1;
      if (t % 15 === 1) t += this.k + 15; else if (t % 15 === 2) t -= 15; else t += 1;
      if (t % 16 === 1) t += this.k + 16; else if (t % 16 === 2) t -= 16; else t += 1;
      if (t % 17 === 1) t += this.k + 17; else if (t % 17 === 2) t -= 17; else t += 1;
      if (t % 18 === 1) t += this.k + 18; else if (t % 18 === 2) t -= 18; else t += 1;
      if (t % 19 === 1) t += this.k + 19; else if (t % 19 === 2) t -= 19; else t += 1;
      if (t % 20 === 1) t += this.k + 20; else if (t % 20 === 2) t -= 20; else t += 1;
      if (t % 21 === 1) t += this.k + 21; else if (t % 21 === 2) t -= 21; else t += 1;
      if (t % 22 === 1) t += this.k + 22; else if (t % 22 === 2) t -= 22; else t += 1;
      if (t > 1e6) t = t % 1000; else if (t < -1e6) t = -(-t % 1000);
    }
    const s = String(t);
    return s.length > 3 ? Number(s.slice(0, 3)) + this.k : t + this.k;
  }
  run() { const xs = [1, 20, 60, 200, 5, 9, 33]; return this.#walk(xs, x => x * 3) + " " + this.#walk(xs, x => x + 1); }
}
console.log(new Big().run());
