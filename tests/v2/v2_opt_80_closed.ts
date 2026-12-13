// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// Closed world for the built-in prototypes (opt closed, predict_inh.rs `proto_free`): a write to an unknown receiver
// changes what every object inherits only when the receiver may be a built-in prototype (or the global object). Here no
// prototype goes anywhere but straight to a property access, so the escaped method's `this[k] = v` leaves `{}` alone,
// while each source written straight away is still seen by every object. (A computed key that yields a built-in
// prototype stops the program: checked by hand, docs/REPORT-v2opt.md.)
const reg: any = {
  put(k: string, v: unknown) {
    (this as any)[k] = v;
  },
};
(globalThis as any).__reg = reg; // the method escapes: its `this` is unknown
const sink: any = (globalThis as any).__reg;
sink.put("alpha", 1);
const plain: any = { a: 1 };
console.log(plain.alpha, sink.alpha, plain.toString === Object.prototype.toString, Object.prototype.hasOwnProperty.call(plain, "a"));
console.log(JSON.stringify(plain), "x".padStart(3, "-"));
(Object.prototype as any).p1 = "p1";
console.log(plain.p1);
const P: any = Array.prototype;
P.p2 = "p2";
console.log(([] as any).p2);
(Object.getPrototypeOf(plain) as any).p3 = "p3";
console.log(plain.p3);
(plain as any)["__proto__"].p4 = "p4"; // (a constant key; a computed one that yields a prototype stops the program)
console.log(({} as any).p4);
(Reflect.get(Object, "prototype") as any).p5 = "p5";
console.log(({} as any).p5);
(plain as any).__proto__.p6 = "p6";
console.log(({} as any).p6);
(Number as any)["prototype"].p7 = "p7";
console.log((5 as any).p7);
(globalThis as any).g1 = "g1";
console.log((globalThis as any).g1);
Object.defineProperty(globalThis, "g2", { value: "g2", configurable: true });
console.log((globalThis as any).g2);
(String.prototype as any).shout = function (this: string) {
  return this.toUpperCase() + "!";
};
console.log(("hi" as any).shout());
class Base {
  hello() {
    return "base";
  }
}
class Sub extends Base {
  poke() {
    (super.hello as any).tag = "t";
    return (Base.prototype.hello as any).tag;
  }
}
console.log(new Sub().poke());
