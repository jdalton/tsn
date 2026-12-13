export {};
// private names through the sites' caches: one site, receivers of many classes, accessors, methods, classes evaluated twice
class A {
  #x = 1; #y: unknown = "y"; static #n = 0;
  #a = 1; #b = 2; #c = 3; #d = 4; #e = 5; #f = 6; #g = 7; #h = 8;
  constructor(readonly tag: string) { A.#n++; }
  get #acc() { return this.#x * 10; }
  set #acc(v: number) { this.#x = v / 2; }
  #m(k: number) { return this.tag + k + this.#x; }
  bump(o: A) { o.#x++; o.#y = { v: o.#x }; o.#acc += 4; return o.#m(o.#acc) + JSON.stringify(o.#y); }
  sum() { return this.#a + this.#b + this.#c + this.#d + this.#e + this.#f + this.#g + this.#h; }
  shift() { this.#h = this.#a; this.#a = this.sum(); return this.#h; }
  static count() { return A.#n; }
  static has(o: object) { return #x in o; }
  static read(o: any) { return o.#x; }
  static write(o: any, v: any) { o.#x = v; return o.#x; }
}
class B extends A { extra = 1; more = 2; other = 3; }
const show = (f: () => unknown) => { try { return String(f()); } catch (e) { return String(e); } };
const all: A[] = [new A("a"), new B("b"), Object.assign(new A("c"), { p: 1, q: 2 }), Object.freeze(new A("d")) as A];
for (let r = 0; r < 3; r++) for (const o of all) console.log(o.bump(all[(r + 1) % 4]), o.sum(), o.shift(), A.has(o), A.read(o));
console.log(A.count(), A.has({}), show(() => A.read({})), show(() => A.read(5)), show(() => A.write({}, 1)), show(() => A.write(null, 1)), show(() => A.read(undefined)), A.write(all[3], 99), show(() => A.read(new Proxy(all[0], {}))));
const make = () => class { #v = 1; static get(o: any) { return o.#v; } static set(o: any, v: number) { o.#v = v; } };
const [P, Q] = [make(), make()];
const [p, q] = [new P(), new Q()];
for (let i = 0; i < 3; i++) { P.set(p, i); Q.set(q, i * 10); console.log(P.get(p), Q.get(q), show(() => P.get(q)), show(() => Q.set(p, 1))); }
class R { #m() { return 1; } get #ro() { return 2; } set #wo(v: number) {} run(k: number) { const t: any = this; return k ? eval0(() => t.#m(), () => t.#ro) : 0; } }
const eval0 = (a: () => number, b: () => number) => a() + b();
console.log(new R().run(1));
let keep: { o: A }[] = [];
for (let i = 0; i < 20000; i++) { const o = new A("g" + i); A.write(o, { i }); if (i % 1000 === 0) keep.push({ o }); }
console.log(keep.map((k) => A.read(k.o).i).join());
