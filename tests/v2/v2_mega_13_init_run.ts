// A constructor's field definitions as one run (tsn2p_init_run, REPORT-v2mega round 3): private fields, private methods,
// public fields, the order of keys, subclasses through a base constructor, a constructor that returns another object,
// values that observe `this`, a field definition that throws in the middle, frozen / non-extensible receivers, and several
// evaluations of one class body.
export class Node1 {
  type: string | null;
  readonly #root: Node1;
  #hasMagic?: boolean;
  #uflag: boolean = false;
  #parts: (string | Node1)[] = [];
  #negs: Node1[] = [];
  count = 0;
  label = "n";
  #emptyExt = false;
  constructor(type: string | null, parent?: Node1) {
    this.type = type;
    this.#root = parent ? parent.#root : this;
    if (type) this.#hasMagic = true;
  }
  #priv() { return this.#parts.length + (this.#uflag ? 1 : 0); }
  push(x: string | Node1) { this.#parts.push(x); this.count++; return this.#priv(); }
  get info() { return [this.type, this.#root === this, this.#hasMagic, this.#uflag, this.#parts.length, this.#negs.length, this.#emptyExt, this.count, this.label].join("|"); }
  static has(o: any) { return #root in o; }
}
let root = new Node1(null);
let acc = "";
for (let i = 0; i < 200; i++) {
  const n = new Node1(i % 3 ? "t" + (i % 5) : null, i % 2 ? root : undefined);
  n.push("x"); if (i % 7 === 0) n.push(root);
  if (i < 4 || i > 197) acc += n.info + ";";
}
console.log(acc);
console.log(Object.keys(root).join(","), JSON.stringify(root), Node1.has(root), Node1.has({}));

// subclasses: the base constructor's run starts from another class each time
class Base { a = 1; b = "b"; #p = [1]; c: number[] = []; get p() { return this.#p.length; } }
class D1 extends Base { d = 4; e = 5; #q = "q"; q() { return this.#q; } }
class D2 extends Base { x = 7; y = 8; z = () => this.x + this.y; }
class D3 extends D1 { f = 6; g = [this.d, this.e]; }
let s = "";
for (let i = 0; i < 60; i++) {
  const o: any = i % 4 === 0 ? new Base() : i % 4 === 1 ? new D1() : i % 4 === 2 ? new D2() : new D3();
  if (i < 8) s += Object.keys(o).join("") + ":" + o.p + (o.q ? o.q() : "") + (o.z ? o.z() + o.z.name : "") + (o.g ? o.g.join("") : "") + " ";
}
console.log(s);

// field values that are anonymous functions and classes get the key as their name
class Named { f = function () {}; g = () => 1; h = class {}; i = 3; j = function inner() {}; }
for (let i = 0; i < 3; i++) { const n: any = new Named(); console.log(n.f.name, n.g.name, n.h.name, n.j.name); }

// initializers that look at `this` between the definitions (no run across them)
class Obs { a = 1; b = Object.keys(this).join(","); c = 2; d = JSON.stringify(this); e = 3; #x = this.e + 1; f = this.#x * 2; }
for (let i = 0; i < 3; i++) console.log(JSON.stringify(new Obs()));

// a constructor that returns another object: the subclass's fields go onto it, also when it is frozen (TypeError in the
// middle: the keys before stay), sealed, or has the key already
class Ret { constructor(o: object) { return o; } }
class Stamp extends Ret { u = 1; v = [2]; #w = 3; x = "x"; w() { return this.#w; } static w(o: any) { return o.#w; } }
const plain: any = {};
new Stamp(plain);
console.log(JSON.stringify(plain), Stamp.w(plain));
try { new Stamp(plain); } catch (e) { console.log((e as Error).constructor.name, JSON.stringify(plain)); }
const hasU: any = { v: "old", zz: 1 };
new Stamp(hasU);
console.log(JSON.stringify(hasU), Object.keys(hasU).join(","));
for (const lock of [Object.freeze, Object.seal, Object.preventExtensions]) {
  const o: any = lock({ u: 0 });
  try { new Stamp(o); console.log("no error"); } catch (e) { console.log((e as Error).constructor.name, JSON.stringify(o), (() => { try { return Stamp.w(o); } catch { return "no #w"; } })()); }
}
const arr: any = [];
new Stamp(arr);
console.log(arr.u, arr.x, arr.length, Stamp.w(arr));
// a setter on the prototype does not see a field definition; an accessor field of the same name is replaced
class WithSetter {}
Object.defineProperty(WithSetter.prototype, "a", { set(_v: number) { console.log("setter ran"); }, configurable: true });
class Over extends WithSetter { a = 5; b = 6; c = 7; }
for (let i = 0; i < 3; i++) console.log(JSON.stringify(new Over()), Object.getOwnPropertyDescriptor(new Over(), "a")!.writable);

// several evaluations of one class body: other private names each time
function make(tag: string) {
  return class K { #a = tag; #b = [tag]; c = tag + "c"; d = 1; static read(o: any) { return o.#a + o.#b.length; } static is(o: any) { return #a in o; } };
}
const K1 = make("1"), K2 = make("2");
let r = "";
for (let i = 0; i < 20; i++) { const a = new K1(), b = new K2(); if (i > 17) r += K1.read(a) + K2.read(b) + K1.is(b) + K2.is(a) + a.c + b.c + " "; }
console.log(r);
try { K1.read(new K2()); } catch (e) { console.log((e as Error).constructor.name); }

// computed and symbol field keys, static fields
const sym: unique symbol = Symbol("s"); const k0 = "k0" as const, k1 = "k1" as const;
class Comp { [k0] = 1; [sym] = 2; [k1] = 3; static s1 = "s1"; static s2 = [1]; static #s3 = 3; static get s3() { return Comp.#s3; } }
for (let i = 0; i < 3; i++) { const c: any = new Comp(); console.log(Object.keys(c).join(","), c[sym], Comp.s1, Comp.s2.length, Comp.s3); }
