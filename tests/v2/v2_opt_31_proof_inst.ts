export {};
// Proof rule (a): instance slots without a hidden-class test when nothing can change an instance's keys after
// construction (predict_class.rs inst_keys_proven). Each class below is touched by one operation that must cancel the
// proof (the access keeps its test and takes the generic path when the layout changed); P / Sub keep it.

class P {
  a: number;
  b: string;
  constructor(a: number, b: string) {
    this.a = a;
    this.b = b;
  }
  sum(): number {
    return this.a + this.b.length;
  }
}
class Sub extends P {
  c: number;
  constructor(a: number, b: string, c: number) {
    super(a, b);
    this.c = c;
  }
  sum(): number {
    return super.sum() + this.c;
  }
}
const ps: P[] = [new P(1, "x"), new Sub(2, "yy", 3), new P(4, "zzz")];
let t = 0;
for (let i = 0; i < ps.length; i++) t += ps[i].sum() + ps[i].a;
console.log("P/Sub", t, ps[1].b, (ps[1] as Sub).c);

// a key added after construction
class Grow {
  x: number;
  constructor(x: number) {
    this.x = x;
  }
}
const g1 = new Grow(1);
(g1 as any).extra = 5;
console.log("grow", g1.x, (g1 as any).extra, Object.keys(g1).join(","));

// delete
class Del {
  u: number;
  v: number;
  constructor() {
    this.u = 1;
    this.v = 2;
  }
}
const d1 = new Del();
delete (d1 as any).u;
console.log("delete", d1.v, d1.u, Object.keys(d1).join(","));

// defineProperty on the instance (an accessor replaces a data key)
class Def {
  w: number;
  constructor() {
    this.w = 1;
  }
}
const df = new Def();
Object.defineProperty(df, "w", { get: () => 42 });
console.log("defineProperty", df.w);

// setPrototypeOf / __proto__
class SP {
  q: number;
  constructor() {
    this.q = 7;
  }
}
const sp = new SP();
Object.setPrototypeOf(sp, { hello: () => "hi" });
console.log("setPrototypeOf", sp.q, (sp as any).hello());
class PR {
  r: number;
  constructor() {
    this.r = 8;
  }
}
const pr = new PR();
(pr as any).__proto__ = { k: 1 };
console.log("__proto__", pr.r, (pr as any).k);

// Object.assign into an instance
class AS {
  m: number;
  constructor() {
    this.m = 1;
  }
}
const as1 = new AS();
Object.assign(as1, { n: 2, m: 3 });
console.log("assign", as1.m, (as1 as any).n);

// Reflect
class RF {
  s: number;
  constructor() {
    this.s = 1;
  }
}
const rf = new RF();
Reflect.set(rf, "t", 9);
Reflect.deleteProperty(rf, "s");
console.log("Reflect", rf.s, (rf as any).t);

// freeze: the write throws in strict mode
class FZ {
  f: number;
  constructor() {
    this.f = 1;
  }
}
const fz = new FZ();
Object.freeze(fz);
try {
  fz.f = 2;
} catch (e) {
  console.log("freeze", (e as Error).constructor.name, fz.f);
}

// a computed-key write
class CK {
  h: number;
  constructor() {
    this.h = 1;
  }
}
const ck = new CK();
const key = ["h", "i"][Date.now() > 0 ? 1 : 0];
(ck as any)[key] = 5;
console.log("computed", ck.h, (ck as any).i);

// an instance handed to unknown code (a callback of a native)
class Esc {
  e: number;
  constructor() {
    this.e = 1;
  }
}
const es = new Esc();
[es].forEach((o: any) => {
  o.more = 2;
});
console.log("escape", es.e, (es as any).more);
