// Fuzz bug 6 (seed 11698): a subclass that overrides only the setter of an accessor gets an own accessor pair without a getter:
// reading gives undefined (it kept the inherited getter). Static and virtual (through the base type) reads, and a setter-only class.
class A {
  v = 1;
  get d(): number { return this.v * 2; }
  set d(x: number) { this.v = x; }
  get s(): string | undefined { return "s" + this.v; }
  set s(x: string | undefined) { this.v = 0; }
}
class B extends A {
  override set d(x: number) { this.v = x + 100; }
  override set s(x: string | undefined) { this.v = -1; }
}
class C extends A {
  override get d(): number { return 7; }
}
class D extends B {
  override get d(): number { return 40; }
  override set d(x: number) { this.v = x; }
}
class W {
  last = 0;
  set w(x: number) { this.last = x; }
}
const b = new B();
console.log(b.d, b.s);
b.d = 5;
console.log(b.v, b.d, b.d === undefined, String(b.s));
const a: A = b;
console.log(a.d, a.s);
a.d = 9;
console.log(b.v);
const xs: A[] = [new A(), new B(), new C(), new D()];
for (const x of xs) console.log(x.d, x.s);
const w = new W();
w.w = 3;
console.log(w.last, w.w);
