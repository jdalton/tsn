// Object.freeze / seal / preventExtensions of an object literal or a class instance do not make it escape (the frozen
// fact, docs/design-v2-ir.md §3.5): the solve keeps its site and its values, and no prediction that a write or a new key
// of it succeeds stays. Every write after freezing must throw as in Node (strict mode: the same TypeError text), in the
// methods called on frozen and unfrozen objects alike, in hot loops and in the copies the compiler specializes.
export {};
const out: string[] = [];
const err = (f: () => unknown): string => {
  try { return 'no throw ' + String(f()); } catch (e) { return (e as Error).constructor.name + ': ' + (e as Error).message; }
};

// a class whose constructor may freeze its instance; a method writing a field, called on both kinds
class Pt {
  x: number;
  y: number;
  constructor(x: number, y: number, fr: boolean) {
    this.x = x;
    this.y = y;
    if (fr) Object.freeze(this);
  }
  set(v: number) { this.x = v; }
  get() { return this.x + this.y; }
}
let s = 0;
for (let i = 0; i < 3000; i++) {
  const p = new Pt(i, 1, (i & 1) === 1);
  if ((i & 1) === 0) p.set(i * 2);
  s += p.get();
}
out.push(String(s));
{
  const a = new Pt(1, 2, false), b = new Pt(3, 4, true);
  a.set(10);
  out.push(err(() => b.set(10)), String(a.get()), String(b.get()));
  out.push(err(() => { b.y = 7; return b.y; }), err(() => { (b as any).z = 1; return 0; }));
}

// a class whose instances are frozen after construction, some of them: its writes are no proof
class Q {
  a: number;
  b: number;
  constructor(a: number, b: number) { this.a = a; this.b = b; }
  set(v: number) { this.a = v; }
  sum() { return this.a + this.b; }
}
let qs = 0;
for (let i = 0; i < 3000; i++) {
  const q = new Q(i, 2);
  if (i % 5 === 0) Object.freeze(q);
  else if (i % 5 === 1) Object.seal(q);
  try { q.set(i + 1); } catch (e) { qs -= 1000; }
  qs += q.sum();
}
out.push(String(qs));
{
  const q = new Q(1, 2), r = new Q(3, 4);
  Object.freeze(r);
  q.set(5);
  out.push(err(() => { r.set(6); return r.a; }), err(() => { r.b = 1; return r.b; }), String(q.sum() + r.sum()));
}

// a frozen class prototype: its methods still called directly; a write of a method name to an instance (inherited
// read-only) throws, in the constructor too; a write to the prototype throws
class K {
  v: number;
  constructor(v: number) { this.v = v; }
  inc() { return this.v + 1; }
}
Object.freeze(K.prototype);
let ks = 0;
for (let i = 0; i < 3000; i++) ks += new K(i).inc();
out.push(String(ks));
{
  const k = new K(1);
  out.push(err(() => { (k as any).inc = () => 5; return k.inc(); }), err(() => { (K.prototype as any).dec = 1; return 0; }));
}
class KF {
  inc: unknown;
  constructor() { this.inc = 1; }
}
for (let i = 0; i < 2; i++) out.push(String(new KF().inc));
Object.freeze(KF.prototype);
class KG {
  constructor() { (this as any).inc = 2; }
  inc() { return 0; }
}
Object.freeze(KG.prototype);
for (let i = 0; i < 2; i++) out.push(err(() => (new KG() as any).inc));

// a frozen class and a frozen function: static members stay, calls and construction work (the TypeError of a write
// to a function quotes its source: not supported)
class ST {
  static base = 10;
  static make(v: number) { return new ST(v + ST.base); }
  v: number;
  constructor(v: number) { this.v = v; }
}
Object.freeze(ST);
let sts = 0;
for (let i = 0; i < 100; i++) sts += ST.make(i).v;
out.push(String(sts), String(Object.isFrozen(ST)), String(ST.base));
function fnf(x: number) { return x * 2; }
(fnf as any).tag = 'f';
Object.freeze(fnf);
out.push(String(fnf(21)), String((fnf as any).tag), String(Object.isFrozen(fnf)));

// a factory returning a frozen literal of methods (the "field object" shape): calls through it, writes after freezing
function field(m: number) {
  return Object.freeze({
    m,
    add(a: number, b: number) { return (a + b) % m; },
    mul(a: number, b: number) { return (a * b) % m; },
  });
}
const F7 = field(7), F11 = field(11);
let t = 1;
for (let i = 0; i < 5000; i++) t = F7.add(F7.mul(t, 3), i & 3) + F11.mul(i, i);
out.push(String(t), String(F7.m), String(Object.isFrozen(F7)));
out.push(err(() => { (F7 as any).m = 3; return F7.m; }), err(() => { (F7 as any).sub = 3; return 0; }));
out.push(err(() => { (F11 as any).add = () => 0; return F11.add(1, 2); }));

// freeze returns its argument; seal and preventExtensions let existing keys be written
{
  const o = { a: 1, b: 2 };
  const r = Object.freeze(o);
  out.push(String(r === o), err(() => { o.a = 5; return o.a; }));
  const q = { a: 1, b: 2 };
  Object.seal(q);
  q.a = 9;
  out.push(String(q.a), err(() => { (q as any).c = 1; return 0; }));
  const n = { a: 1 };
  Object.preventExtensions(n);
  n.a = 4;
  out.push(String(n.a), err(() => { (n as any).k = 1; return 0; }));
}

// one literal site, frozen on some paths only; a function writing through it
function w(o: { x: number; y: number }, v: number) { o.x = v; return o.x + o.y; }
let u = 0;
for (let i = 0; i < 2000; i++) {
  const o = { x: i, y: 1 };
  if (i % 3 === 0) Object.freeze(o);
  try { u += w(o, i * 2); } catch (e) { u -= 1; }
}
out.push(String(u));

// push and index writes after freezing an array
{
  const a = [1, 2];
  Object.freeze(a);
  out.push(err(() => a.push(3)), err(() => { a[0] = 9; return a[0]; }), String(a.length));
  const b: number[] = [];
  for (let i = 0; i < 100; i++) b.push(i);
  Object.seal(b);
  b[3] = 30;
  out.push(err(() => b.push(1)), String(b[3]), String(b.length));
}
console.log(out.join('\n'));
