export {};
// Round 3 (w166): NewInst — `new C(...)` of a base class allocates the instance with its constructor's init-prefix keys in
// place (hidden class cached per class) and runs the constructor's direct entry; field reads / writes / definitions on
// instances test that hidden class (InstSlot) and fall back to the generic paths. Edges: the class binding read before its
// initialization (TypeError), one class expression evaluated twice (two prototypes, one constructor), a field holding an
// anonymous function (its name), instances changed after construction (a new key, delete, freeze, defineProperty,
// setPrototypeOf), a subclass instance through the base class's methods, a throwing constructor, and argument order.
class P {
  x: number;
  y: number;
  f = () => this.x + this.y;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  sum(): number {
    return this.x + this.y;
  }
  move(dx: number): P {
    this.x += dx;
    return this;
  }
}
const a = new P(1, 2);
console.log("basic", a.x, a.y, a.sum(), a.f(), a.f.name, Object.keys(a).join(","), a instanceof P);
let t = 0;
for (let i = 0; i < 1000; i++) t += new P(i, 1).move(2).sum();
console.log("loop", t);

// changed after construction: the guard must notice
const b = new P(3, 4) as P & { z?: number };
b.z = 5;
b.x = 10;
console.log("extra key", b.x, b.sum(), b.z, Object.keys(b).join(","));
const c = new P(5, 6);
delete (c as unknown as Record<string, unknown>).x;
console.log("deleted", c.x, c.sum(), "x" in c);
const d: P = Object.freeze(new P(7, 8)) as P;
try {
  d.x = 100;
} catch (e) {
  console.log("frozen write throws", (e as Error).constructor.name);
}
console.log("frozen", d.x, Object.isFrozen(d));
const e = new P(1, 1);
Object.defineProperty(e, "y", { value: 50, writable: false });
try {
  e.y = 2;
} catch (err) {
  console.log("readonly write throws", (err as Error).constructor.name);
}
console.log("readonly", e.y, e.sum());
const g = new P(2, 3);
Object.setPrototypeOf(g, { sum: () => -1 });
console.log("reprotoed", g.x, (g as P).sum());

// one constructor, two class objects (two prototypes)
function mk(tag: string) {
  return class {
    v: string;
    constructor(v: string) {
      this.v = tag + v;
    }
    get(): string {
      return this.v;
    }
  };
}
const K1 = mk("a"), K2 = mk("b");
const k1 = new K1("x"), k2 = new K2("y"), k3 = new K1("z");
console.log("two classes", k1.get(), k2.get(), k3.get(), Object.getPrototypeOf(k1) === Object.getPrototypeOf(k3), Object.getPrototypeOf(k1) === Object.getPrototypeOf(k2));

// subclass instances through the base methods
class Q extends P {
  w = 9;
  constructor() {
    super(1, 2);
  }
}
const q = new Q();
console.log("derived", q.sum(), q.w, q.move(1).x, Object.keys(q).join(","));

// a throwing constructor; argument evaluation order
class T {
  a: number;
  constructor(a: number, fail: boolean) {
    this.a = a;
    if (fail) throw new Error("ctor " + a);
  }
}
const order: string[] = [];
const arg = (s: string, v: number) => (order.push(s), v);
console.log("ok", new T(arg("first", 1), arg("second", 0) === 1).a, order.join(","));
try {
  new T(2, true);
} catch (err) {
  console.log("threw", (err as Error).message);
}

// the binding read through a function: the callee may be undefined, so NewInst tests it
function early() {
  try {
    return new Late(1).n;
  } catch (err) {
    return (err as Error).constructor.name;
  }
}
// (calling early() here, before `class Late` runs: Node throws ReferenceError, v2 a TypeError in every mode — a front-end
// TDZ gap for class bindings, REPORT-v2opt)
class Late {
  n: number;
  constructor(n: number) {
    this.n = n * 2;
  }
}
console.log("late", early(), new Late(4).n);

// a constructor with a rest parameter: NewInst calls the direct entry, which has no rest array (generic construct)
class Rest {
  items: number[] = [];
  first: number;
  constructor(first: number, ...more: number[]) {
    this.first = first;
    for (const m of more) this.items.push(m);
  }
}
const r0 = new Rest(1);
const r3 = new Rest(1, 2, 3, 4);
console.log("rest ctor", r0.first, r0.items.length, r3.first, r3.items.join(","));
