// Method calls on receivers the solve knows nothing about, whose target is guessed from the names called together
// (src/predict_names.rs co_named) or from the argument count: the guess is only compared at run time, so every other
// receiver — another class, a literal with the same names, a replaced method, an own property over the prototype's, a
// getter, a non-function, a primitive, undefined — must behave as in Node.
class Fld {
  ORDER: number;
  constructor(o: number) { this.ORDER = o; }
  add(a: number, b: number): number { return (a + b) % this.ORDER; }
  sub(a: number, b: number): number { return (a - b + this.ORDER) % this.ORDER; }
  mul(a: number, b: number): number { return (a * b) % this.ORDER; }
  sqr(a: number): number { return (a * a) % this.ORDER; }
  eql(a: number, b: number): boolean { return a === b; }
}
// a second holder of add / sub / mul (not of sqr / eql)
function poly(m: number) {
  return {
    m,
    add: (a: number, b: number): number => a + b + m,
    sub: (a: number, b: number): number => a - b - m,
    mul(a: number, b: number): number { return a * b * this.m; },
  };
}
// what the solve cannot follow: the options go through a copy with computed keys
function validated(o: Record<string, unknown>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  for (const k of Object.keys(o)) r[k] = o[k];
  return r;
}
interface F { add(a: number, b: number): number; sub(a: number, b: number): number; mul(a: number, b: number): number; sqr?(a: number): number; eql?(a: number, b: number): boolean; }
function curve(opts: Record<string, unknown>) {
  const Fp = validated(opts).Fp as F;
  class Pt {
    x: number; y: number;
    constructor(x: number, y: number) { this.x = x; this.y = y; }
    // (mul, add, sub alone: two holders have all three; sqr / eql in the other functions of the factory leave one)
    add(o: Pt): Pt {
      const a = Fp.mul(this.x, o.x), b = Fp.mul(this.y, o.y);
      const c = Fp.add(a, b), d = Fp.sub(a, b);
      return new Pt(Fp.add(c, Fp.mul(d, 3)), Fp.sub(Fp.mul(c, d), 1));
    }
    double(): Pt { return new Pt(Fp.sqr!(this.x), Fp.mul(this.y, 2)); }
    equals(o: Pt): boolean { return Fp.eql!(this.x, o.x) && Fp.eql!(this.y, o.y); }
  }
  return { Pt, mulA: (x: number): number => Fp.mul(7, x) };
}
function run(name: string, fp: unknown, rounds: number): void {
  let line = name + ":";
  try {
    const { Pt, mulA } = curve({ Fp: fp });
    let p = new Pt(3, 5), q = new Pt(7, 11);
    for (let i = 0; i < rounds; i++) { p = p.add(q); q = q.add(p); }
    line += " " + p.x + "," + p.y + " " + q.x + "," + q.y + " " + mulA(6);
    const d = p.double();
    line += " " + d.x + "," + d.y + " " + d.equals(d) + " " + d.equals(p);
  } catch (e) { line += " " + (e as Error).name + ": " + (e as Error).message; }
  console.log(line);
}
run("class", new Fld(1000003), 50);
run("class 2", new Fld(97), 50);
run("literal", poly(1), 3);
// a subclass that overrides one method, an instance with an own property over the prototype's
class Fld2 extends Fld { mul(a: number, b: number): number { return (a * b + 1) % this.ORDER; } }
run("subclass", new Fld2(1000003), 50);
const own = new Fld(1000003);
(own as unknown as Record<string, unknown>).mul = function (this: Fld, a: number, b: number): number { return (a * b + 2) % this.ORDER; };
run("own property", own, 50);
// a getter that gives the method, a method that is not a function, a missing method, primitives
const viaGetter = Object.create(new Fld(101), { mul: { get() { return (a: number, b: number) => a * b % 13; } } });
run("getter", viaGetter, 5);
run("not a function", Object.assign(Object.create(Fld.prototype), { ORDER: 11, mul: 4 }), 1);
run("missing", { add: (a: number, b: number) => a + b, sub: (a: number, b: number) => a - b }, 1);
run("undefined", undefined, 1);
run("null", null, 1);
run("number", 5, 1);
run("string", "s", 1);
// the method replaced on the prototype between calls, and inside a call
{
  const f = new Fld(1000003);
  const { Pt } = curve({ Fp: f });
  let p = new Pt(2, 3);
  const q = new Pt(5, 7);
  const out: string[] = [];
  for (let i = 0; i < 6; i++) {
    if (i === 2) Fld.prototype.mul = function (this: Fld, a: number, b: number): number { return (a * b + 5) % this.ORDER; };
    if (i === 4) Fld.prototype.add = function (this: Fld, a: number, b: number): number { Fld.prototype.sub = function (a: number, b: number): number { return a - b; }; return (a + b) % this.ORDER; };
    p = p.add(q);
    out.push(p.x + "," + p.y);
  }
  console.log("replaced: " + out.join(" "));
}
// more arguments than parameters, fewer, a `this` the method reads
{
  const f = new Fld(1009) as unknown as { add(...a: number[]): number; sqr(...a: number[]): number; mul(...a: number[]): number; eql(...a: unknown[]): boolean };
  const g = validated({ f }).f as typeof f;
  let s = 0;
  for (let i = 0; i < 20; i++) s += g.add(i, 2, 99) + g.sqr(i, 5) + (g.eql(i) ? 1 : 0) + (Number.isNaN(g.mul(i)) ? 1 : 0);
  console.log("arguments: " + s);
}
// one name alone: the function of that name with as many parameters as the call passes
class V2 { x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } plus(o: V2): V2 { return new V2(this.x + o.x, this.y + o.y); } }
class Acc { n = 0; plus(a: number, b: number): Acc { this.n += a * b; return this; } }
function sum(items: unknown[], zero: unknown): unknown {
  let p = zero as { plus(o: unknown): unknown };
  for (const it of items) p = p.plus(it) as typeof p;
  return p;
}
{
  const vs: unknown[] = [];
  for (let i = 0; i < 30; i++) vs.push(new V2(i, 2 * i));
  const r = sum(validated({ vs }).vs as unknown[], new V2(0, 0)) as V2;
  console.log("plus: " + r.x + "," + r.y);
  // (the other class through the same call: one argument, its second parameter undefined)
  const a = sum([1, 2, 3], new Acc()) as Acc;
  console.log("plus other: " + a.n);
  const lit = { t: 0, plus(k: number) { lit.t += k; return this; } };
  const l = sum([1, 2, 3], lit) as { t: number };
  console.log("plus literal: " + l.t);
}
