export {};
// Method calls by class hierarchy (opt cha, predict_class.rs `method_cands`, IPred::ProtoDirect / Direct):
// a receiver that may be undefined (a field read before its constructor stored it), two classes behind one call,
// a typed result through the identity-tested direct call, a method replaced on one instance (the test misses).

interface Sink { onx(a: number, b: number): number; ony(a: number): boolean }

class Tok {
  index = 0;
  cbs: Sink | undefined;
  constructor(cbs?: Sink) { if (cbs) this.cbs = cbs; }
  run(n: number): number {
    let t = 0;
    for (let i = 0; i < n; i++) {
      this.index = i;
      if (i & 1) t += this.cbs!.onx(i, this.index);
      else if (this.cbs!.ony(i)) t++;
    }
    return t;
  }
}

class Par implements Sink {
  sum = 0;
  onx(a: number, b: number): number { this.sum += a + b; return a * 2; }
  ony(a: number): boolean { this.sum -= a; return (a & 2) === 0; }
}

const p = new Par();
console.log(new Tok(p).run(1000), p.sum);
try {
  new Tok().run(2);
} catch (e) {
  console.log("no sink:", e instanceof TypeError);
}

// two classes, one call site: both methods
class A { area(): number { return 1; } }
class B { area(): number { return 2; } }
function total(xs: (A | B)[]): number { let t = 0; for (const x of xs) t += x.area(); return t; }
console.log(total([new A(), new B(), new A()]));

// a method replaced on one instance through a computed key: that call takes the generic path
class C {
  k = 3;
  twice(x: number): number { return x * this.k; }
}
const cs: C[] = [new C(), new C()];
const mname = ["tw", "ice"].join("");
(cs[1] as any)[mname] = function (this: C, x: number) { return -x; };
let s = 0;
for (let i = 0; i < 10; i++) s += cs[i & 1].twice(i);
console.log(s);

// a receiver handed to unknown code: still the right method
class D { v = 5; get2(): number { return this.v * 2; } }
const holder: any = Object.assign({}, { d: new D() });
const ds: D[] = [holder.d, new D()];
let u = 0;
for (const d of ds) u += d.get2();
console.log(u);

// a proven target behind a receiver that may be undefined: the load is only the test (it throws where JS loads the
// method: before the arguments are evaluated), in and out of try
class Sink2 { n = 0; hit(a: number): number { this.n += a; return this.n; } }
class Holder { s: Sink2 | undefined; constructor(on: boolean) { if (on) this.s = new Sink2(); } }
const order: string[] = [];
function arg(x: number): number { order.push("arg" + x); return x; }
function drive(h: Holder): number { return h.s!.hit(arg(1)) + h.s!.hit(arg(2)); }
console.log(drive(new Holder(true)), order.join(","));
order.length = 0;
try { drive(new Holder(false)); } catch (e) { console.log((e as Error).constructor.name, (e as Error).message, "args:", order.join(",")); }
function drive2(h: Holder): string {
  let keep = { v: "kept" };
  try { h.s!.hit(arg(3)); } catch { return keep.v + ":" + order.join(","); }
  return "ok";
}
console.log(drive2(new Holder(false)), drive2(new Holder(true)));
