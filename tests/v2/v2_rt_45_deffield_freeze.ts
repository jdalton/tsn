// Class fields defined on instances the compiler does not allocate with their keys (the constructor observes `this`:
// Object.freeze(this) at its end), through the runtime's cache of new-key transitions (rt/tsn2_class.h tsn2_def_field),
// and Object.freeze / seal / preventExtensions through the cache of integrity transitions (rt/tsn2_integ.h). Every
// object must end with the same keys, order, attributes and integrity as in Node, however its class was reached.
export {};
const out: string[] = [];
const desc = (o: object): string =>
  Reflect.ownKeys(o).map((k) => {
    const d = Object.getOwnPropertyDescriptor(o, k)!;
    return `${String(k)}:${d.writable ? 'w' : '-'}${d.enumerable ? 'e' : '-'}${d.configurable ? 'c' : '-'}`;
  }).join(',') + ` ext=${Object.isExtensible(o)} sealed=${Object.isSealed(o)} frozen=${Object.isFrozen(o)}`;

function check(x: unknown): bigint | number | string {
  if (typeof x === 'bigint' && x < 0n) throw new Error('negative');
  return x as bigint;
}
function make(tag: number) {
  class P {
    readonly X: bigint | number | string;
    readonly Y: bigint | number | string;
    readonly Z: bigint | number | string;
    constructor(x: unknown, y: unknown, z: unknown) {
      this.X = check(x);
      this.Y = check(y);
      this.Z = check(z);
      Object.freeze(this);
    }
    sum(): string { return `${tag}:${String(this.X)}/${String(this.Y)}/${String(this.Z)}`; }
  }
  return P;
}
const P1 = make(1), P2 = make(2);
let acc = '';
for (let i = 0; i < 2000; i++) {
  const p = i % 3 ? new P1(BigInt(i), BigInt(i * 2), 1n) : new P2(i, `s${i}`, i * 0.5);
  if (i % 499 === 0) acc += p.sum() + ';';
  if (i % 997 === 0) out.push(desc(p));
}
out.push(acc);
// writes to a frozen instance fail (strict mode: TypeError), adding keys too
{
  const p = new P1(1n, 2n, 3n);
  try { (p as any).X = 5n; out.push('no throw'); } catch (e) { out.push((e as Error).constructor.name); }
  try { (p as any).W = 5n; out.push('no throw'); } catch (e) { out.push((e as Error).constructor.name); }
  out.push(String(p.X));
}
// a constructor that throws half-way leaves a partly built object (not reachable) and the next one is complete
{
  try { new P1(1n, -1n, 0n); } catch (e) { out.push((e as Error).message); }
  out.push(desc(new P1(4n, 5n, 6n)));
}
// fields whose values are functions get the key as name (also on a cache hit)
class F {
  f = function () { return 1; };
  g = () => 2;
  h: unknown;
  constructor(v: unknown) { this.h = v; Object.freeze(this); }
}
for (let i = 0; i < 3; i++) {
  const f = new F(i);
  out.push(`${f.f.name} ${f.g.name} ${String(f.h)} ${desc(f)}`);
}
// derived classes: the base's fields, then the derived ones; a field shadowing a base field; seal and preventExtensions
class B { a = 1; b: number; constructor() { this.b = 2; } }
class D extends B { c = 3; a = 4; constructor() { super(); Object.seal(this); } }
class E extends B { d = 5; constructor() { super(); Object.preventExtensions(this); } }
for (let i = 0; i < 3; i++) {
  out.push(desc(new D()), desc(new E()), desc(new B()));
}
// the same class reached frozen, sealed, non-extensible, and then a stronger level on top
for (let i = 0; i < 3; i++) {
  const a = new B(), b = new B(), c = new B();
  Object.preventExtensions(a); Object.seal(b); Object.freeze(c);
  Object.seal(a); Object.freeze(b);
  out.push(desc(a), desc(b), desc(c));
  const d = new B();
  Object.defineProperty(d, 'a', { enumerable: false });
  Object.freeze(d);
  out.push(desc(d));
}
// arrays, functions, literals, a computed and a symbol key
{
  const s = Symbol('s');
  class K { [s] = 1; ['k1'] = 2; 0 = 3; constructor() { Object.freeze(this); } }
  for (let i = 0; i < 2; i++) out.push(desc(new K()));
  for (let i = 0; i < 2; i++) {
    const a = Object.freeze([1, 2, 3]);
    const fn = Object.freeze(function q() {});
    const l = Object.freeze({ x: 1, y: { z: 2 } });
    out.push(desc(a), String(Object.isFrozen(fn)), desc(l), String(Object.isFrozen(l.y)));
    try { (a as any).push(4); } catch (e) { out.push((e as Error).constructor.name); }
  }
}
// an instance that gets an extra key before its fields (a base constructor that writes an unexpected key)
class X0 { constructor(k: string) { (this as any)[k] = 0; } }
class X1 extends X0 { p = 1; q = 2; constructor(k: string) { super(k); Object.freeze(this); } }
for (const k of ['m', 'n', 'm', 'p']) out.push(desc(new X1(k)));
// new.target other than the constructor (Reflect.construct, subclasses): the instance's prototype is new.target's
// `prototype`; a class's `prototype` cannot be replaced; an ordinary function's can
{
  class R0 { v = 1; }
  class R1 { w = 2; m() { return 'R1'; } }
  for (let i = 0; i < 3; i++) {
    const a = Reflect.construct(R0, [], R1) as unknown as R1;
    out.push(`${Object.getPrototypeOf(a) === R1.prototype} ${a.m()} ${desc(a)} ${desc(new R0())}`);
  }
  try { Object.defineProperty(R0, 'prototype', { value: {} }); out.push('redefined'); } catch (e) { out.push((e as Error).constructor.name); }
  out.push(String(Object.getPrototypeOf(new R0()) === R0.prototype));
  function Fn(this: any) { this.z = 1; }
  const p1 = { tag: 'p1' }, p2 = { tag: 'p2' };
  Fn.prototype = p1;
  for (let i = 0; i < 2; i++) {
    const r = Reflect.construct(R0, [], Fn);
    out.push(`${(r as any).tag} ${desc(r)}`);
    Fn.prototype = p2;
  }
}
console.log(out.join('\n'));
