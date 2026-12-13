export {};
// class instances as prediction sites (src/predict_class.rs): methods resolve through the prototype site;
// every case that must bail (ctor returns an object, new.target, extends of a non-class, proto mutation) prints
// the same as Node

class Vec {
  x: number;
  y: number;
  static count = 0;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    Vec.count++;
  }
  add(o: Vec): Vec {
    return new Vec(this.x + o.x, this.y + o.y);
  }
  get len2(): number {
    return this.x * this.x + this.y * this.y;
  }
  set both(v: number) {
    this.x = v;
    this.y = v;
  }
  static zero(): Vec {
    return new Vec(0, 0);
  }
}
let acc = Vec.zero();
for (let i = 0; i < 10; i++) acc = acc.add(new Vec(i, 1));
console.log(acc.x, acc.y, acc.len2, Vec.count);
acc.both = 3;
console.log(acc.x, acc.y, acc.len2, acc instanceof Vec);

// derived: super calls, overridden method called by the base before derived fields exist
class Base {
  tag: string;
  constructor() {
    this.tag = this.describe();
  }
  describe(): string {
    return "base";
  }
  step(n: number): number {
    return n + 1;
  }
}
class Derived extends Base {
  extra = 5;
  constructor() {
    super();
  }
  describe(): string {
    return "derived:" + String((this as any).extra);
  }
  step(n: number): number {
    return super.step(n) * 2 + this.extra;
  }
}
const d = new Derived();
let s = 0;
for (let i = 0; i < 5; i++) s = d.step(s);
console.log(d.tag, s, d instanceof Base, d instanceof Derived, new Base().tag);

// constructor returning an object
class Ret {
  a = 1;
  constructor(flag: boolean) {
    if (flag) return { a: 42, b: 7 } as any;
  }
  m(): number {
    return this.a;
  }
}
const r1 = new Ret(false), r2: any = new Ret(true);
console.log(r1.m(), r2.a, r2.b, typeof r2.m, r2 instanceof Ret);

// new.target
class NT {
  kind: string;
  constructor() {
    this.kind = new.target === NT ? "nt" : "sub";
  }
}
class NT2 extends NT {}
console.log(new NT().kind, new NT2().kind);

// extends a non-class / null-ish function / built-in
function OldStyle(this: any, v: number) {
  this.v = v;
}
OldStyle.prototype.get = function (this: any) {
  return this.v * 10;
};
class FromFn extends (OldStyle as any) {
  constructor() {
    super(4);
  }
}
const ff: any = new FromFn();
console.log(ff.get(), ff.v);
class MyArr extends Array<number> {
  sum(): number {
    let t = 0;
    for (const v of this) t += v;
    return t;
  }
}
const ma = new MyArr();
ma.push(1, 2, 3);
console.log(ma.sum(), ma.length, Array.isArray(ma));

// prototype mutated after construction
class Mut {
  f(): string {
    return "orig";
  }
}
const mu = new Mut();
console.log(mu.f());
(Mut.prototype as any).f = () => "patched";
console.log(mu.f());
Object.setPrototypeOf(mu, { f: () => "swapped" });
console.log(mu.f(), mu instanceof Mut);
const own = new Mut();
(own as any).f = () => "own";
console.log(own.f(), new Mut().f());

// constructed at many sites
class P {
  constructor(public v: number) {}
  dbl(): number {
    return this.v * 2;
  }
}
const ps = [new P(1), new P(2), new P(3), new P(4), new P(5), new P(6)];
let t = 0;
for (const p of ps) t += p.dbl();
console.log(t);

// private fields and methods
class Priv {
  #n = 0;
  #inc(): void {
    this.#n++;
  }
  bump(): number {
    this.#inc();
    return this.#n;
  }
}
const pv = new Priv();
pv.bump();
console.log(pv.bump());

// class expression stored in a variable and reassigned
let K: any = class {
  g() {
    return "k1";
  }
};
const k1 = new K();
K = class {
  g() {
    return "k2";
  }
};
console.log(k1.g(), new K().g());

// setter-only accessor reads undefined
class SetOnly {
  last = 0;
  set w(x: number) {
    this.last = x;
  }
}
const so: any = new SetOnly();
so.w = 3;
console.log(so.last, so.w);

// the implicit derived constructor: no field initializer runs when super() throws (emit_c.rs)
let cnt = 0;
class PBase {
  constructor(ok: boolean) {
    if (!ok) throw new Error("no");
  }
}
class PImpl extends PBase {
  n = ++cnt;
}
try {
  new PImpl(true);
  new PImpl(false);
} catch (e) {
  console.log("caught", (e as Error).message, cnt);
}
