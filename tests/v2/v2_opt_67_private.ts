export {};
// Private names: what they hold is known to the class's code only, at a slot of the object
class Counter {
  #n = 0;
  #step: number;
  label = "c";
  #list: number[] = [];
  #late: any;
  constructor(step: number) { this.#step = step; }
  #bump(k: number): number { this.#n += k * this.#step; this.#list.push(this.#n); return this.#n; }
  tick(k: number): number { return this.#bump(k) + this.#list.length; }
  get n(): number { return this.#n; }
  get #half(): number { return this.#n / 2; }
  set #half(v: number) { this.#n = v * 2; }
  halves(): number { this.#half = this.#half + 1; return this.#half; }
  late(v?: any): any { if (v !== undefined) this.#late = v; return this.#late; }
  static has(o: any): boolean { return #n in o; }
  static peek(o: any): any { return o.#n; }
  static poke(o: any, v: any): void { o.#n = v; }
  static call(o: any): any { return o.#bump(1); }
}
const c = new Counter(3);
let s = 0;
for (let i = 0; i < 100; i++) s += c.tick(i);
console.log(s, c.n, c.halves(), c.late(), c.late("x"), c.late(), Object.keys(c), JSON.stringify(c));
console.log(Counter.has(c), Counter.has({}), Counter.peek(c));
Counter.poke(c, "str" as any);
console.log(Counter.peek(c), (c as any).n);
for (const bad of [{}, null, undefined, 5, Object.create(c), new Proxy(c, {})] as any[]) {
  for (const f of [Counter.peek, (o: any) => Counter.poke(o, 1), Counter.call, Counter.has]) {
    try { console.log(f(bad)); } catch (e: any) { console.log(e.name, f === Counter.peek ? e.message : ""); }
  }
}
// an object of the class changed from outside: keys added, deleted, frozen
const d: any = new Counter(2);
for (let i = 0; i < 40; i++) d["k" + i] = i;
delete d.label; delete d.k3;
console.log(d.tick(2), d.n, Object.keys(d).length);
Object.freeze(d);
console.log(d.tick(2), d.n, Object.isFrozen(d));
// subclasses, a base constructor that observes the object before the subclass's names exist
class Base {
  #id = 7; tag: string;
  constructor() { this.tag = this.init(); }
  init(): string { return "base"; }
  id(): number { return this.#id; }
}
class Sub extends Base {
  #own: any = "own"; after = 1;
  init(): string { try { return String(this.#own); } catch (e: any) { return e.message; } }
  own(): any { return this.#own; }
  set(v: any): any { this.#own = v; return this.id() + String(this.#own); }
}
const sub = new Sub();
console.log(sub.tag, sub.own(), sub.set([1, 2]), sub.id(), new Base().id());
// names of two evaluations of one class are different names
function make(): any {
  return class K { #x = 1; y = 2; static get(o: any): any { return o.#x; } add(o: any): any { return this.#x + o.y + (#x in o ? 10 : 20); } };
}
const A = make(), B = make();
console.log(A.get(new A()), new A().add(new A()), new A().add(new B()));
try { console.log(A.get(new B())); } catch (e: any) { console.log(e.message); }
const made: any[] = [];
for (let i = 0; i < 3; i++) { class L { #v = i; static get(o: any): any { return o.#v; } } made.push(L); }
for (const X of made) for (const Y of made) { try { console.log(X.get(new Y())); } catch (e: any) { console.log("no"); } }
// a name added to an object that is not the class's own
class Ret { constructor(o: any) { return o; } }
class Stamp extends Ret { #mark = "m"; static of(o: any): any { return #mark in o ? o.#mark : "-"; } constructor(o: any) { super(o); } }
const plain: any = { a: 1 };
console.log(Stamp.of(plain), new Stamp(plain) === plain, Stamp.of(plain), Object.keys(plain));
try { new Stamp(plain); } catch (e: any) { console.log(e.message); }
// statics; a method is not writable; only a getter / only a setter
class St { static #count = 0; static next(): number { return ++St.#count; } #m(): number { return 1; } get #g(): number { return 5; } set #w(v: number) { this.seen = v; } seen = 0;
  bad(): string { this.#w = 4; return String(this.seen) + this.#g + this.#m(); } }
St.next(); St.next();
console.log(St.next(), new St().bad());
// undefined first, a number later; read in between by a closure the constructor hands out
class Und { #a: any; #b: any; peek: () => any; constructor() { this.#a = 1; this.peek = () => [this.#a, this.#b]; this.#b = 2; } sum(): number { return this.#a + this.#b; } }
const u = new Und();
console.log(u.peek(), u.sum());
class Early { #a: any; seen: any; constructor() { this.seen = this.get(); this.#a = 1; } get(): any { return this.#a; } }
console.log(new Early().seen, new Early().get());
