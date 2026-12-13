// Stores, compound updates and field addresses through an interface with two producers (per-interface variant: guarded direct
// stores), and a class value typed by a construct signature with many classes behind it (ICtor static members and `new` through
// the common dispatch emitter: method table + per-site inline cache).
interface Counter {
  n: number;
  name: string;
  bump(): void;
}
class A implements Counter {
  n = 0;
  name = "a";
  bump() { this.n += 1; }
}
class B implements Counter {
  name = "b";
  extra = 7;
  n = 100;
  bump() { this.n += 10; }
}
const cs: Counter[] = [new A(), new B(), new A()];
for (let i = 0; i < 4; i++) {
  for (const c of cs) {
    c.bump();
    c.n += i;
    c.n++;
    if (i === 3) c.name = c.name + "!";
  }
}
for (const c of cs) console.log(c.name, c.n);

interface Unit { v: number; show(): string; }
interface UnitCons {
  new (v: number): Unit;
  tag: string;
  make(v: number): Unit;
}
function family(k: number): UnitCons[] {
  const out: UnitCons[] = [];
  for (let i = 0; i < k; i++) {
    class U implements Unit {
      static tag = "u" + i;
      v: number;
      constructor(v: number) { this.v = v * (i + 1); }
      static make(v: number): U { return new U(v + 1); }
      show() { return U.tag + ":" + this.v; }
    }
    out.push(U);
  }
  return out;
}
class X1 implements Unit { static tag = "x1"; v: number; constructor(v: number) { this.v = v; } static make(v: number) { return new X1(-v); } show() { return "x1:" + this.v; } }
class X2 implements Unit { static tag = "x2"; v: number; constructor(v: number) { this.v = v; } static make(v: number) { return new X2(v * 2); } show() { return "x2:" + this.v; } }
class X3 implements Unit { static tag = "x3"; v: number; constructor(v: number) { this.v = v; } static make(v: number) { return new X3(v * 3); } show() { return "x3:" + this.v; } }
class X4 implements Unit { static tag = "x4"; v: number; constructor(v: number) { this.v = v; } static make(v: number) { return new X4(v * 4); } show() { return "x4:" + this.v; } }
class X5 implements Unit { static tag = "x5"; v: number; constructor(v: number) { this.v = v; } static make(v: number) { return new X5(v * 5); } show() { return "x5:" + this.v; } }
const ks: UnitCons[] = [X1, X2, X3, X4, X5, ...family(2)];
let line = "";
for (let r = 0; r < 2; r++) {
  for (const K of ks) {
    const u = new K(r + 2);
    line += K.tag + " " + u.show() + " " + K.make(r).show() + "; ";
  }
}
console.log(line);
