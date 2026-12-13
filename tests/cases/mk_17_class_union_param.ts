class A { pre = "<"; strong(t: string): string { return this.pre + "b>" + t; } text(t: string): string { return "A" + t; } }
class B { strong(t: string): string { return t.toUpperCase(); } text(t: string): string { return "B" + t; } }
class P {
  a = new A();
  b = new B();
  run(xs: string[], r: A | B = this.a): string {
    let out = "";
    for (const x of xs) out += x === "s" ? r.strong(x) : r.text(x);
    return out;
  }
}
const p = new P();
console.log(p.run(["s", "t"]), p.run(["s", "t"], p.b), p.run(["t"], new A()));
