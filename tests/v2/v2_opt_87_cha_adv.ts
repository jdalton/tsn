export {};
// opt cha (predict_class.rs `method_cands`): the cases where the class hierarchy does not give the method called
const dyn = (s: string): string => JSON.parse(JSON.stringify(s));
const out: unknown[] = [];

// an own key deleted: the prototype's method again
class A { m: () => number = () => 1; n(): number { return 10; } }
(A.prototype as any).m = function () { return 2; };
const a = new A();
out.push(a.m());
delete (a as any).m;
out.push(a.m());
// deleted through a computed key
const a2 = new A();
delete (a2 as any)[dyn("m")];
out.push(a2.m(), a2.n());

// an object literal's method deleted / replaced / shadowing its prototype
const base = { f(): string { return "base"; } };
const o1 = { f(): string { return "own"; }, g(): string { return "g"; } };
Object.setPrototypeOf(o1, base);
out.push(o1.f());
delete (o1 as any).f;
out.push(o1.f());
const o2 = { h(): number { return 1; } };
if (dyn("x") === "x") o2.h = () => 2;
out.push(o2.h());

// the prototype's method replaced after instances exist; by name, by computed key, by defineProperty
class B { p(): string { return "p0"; } q(): string { return "q0"; } r(): string { return "r0"; } }
const b = new B();
out.push(b.p(), b.q(), b.r());
B.prototype.p = function () { return "p1"; };
(B.prototype as any)[dyn("q")] = function () { return "q1"; };
Object.defineProperty(B.prototype, dyn("r"), { get() { return () => "r1"; }, configurable: true });
out.push(b.p(), b.q(), b.r());

// an instance whose prototype changes
class C1 { who(): string { return "c1"; } }
class C2 { who(): string { return "c2"; } }
const c = new C1();
out.push(c.who());
Object.setPrototypeOf(c, C2.prototype);
out.push(c.who());
const c3 = new C1();
(c3 as any).__proto__ = { who() { return "lit"; } };
out.push(c3.who());

// a subclass overrides; the base method called on a mixed array; super
class S0 { t(): string { return "s0"; } u(): string { return "u0:" + this.t(); } }
class S1 extends S0 { t(): string { return "s1:" + super.t(); } }
class S2 extends S1 {}
for (const s of [new S0(), new S1(), new S2()]) out.push(s.t(), s.u());

// statics: replaced, inherited, deleted
class T { static make(): string { return "T"; } static other(): string { return "o"; } }
class T2 extends T {}
out.push(T.make(), T2.make());
(T as any)[dyn("make")] = () => "T'";
out.push(T.make(), T2.make());
delete (T as any).other;
try { out.push(T.other()); } catch (e) { out.push((e as Error).constructor.name); }

// a method that may be missing: undefined receiver, undefined method
class M { opt?: () => number; z(): number { return 7; } }
const ms: (M | undefined)[] = [new M(), undefined];
for (const m of ms) { try { out.push(m!.z()); } catch (e) { out.push((e as Error).constructor.name); } }
const m0 = new M();
try { out.push(m0.opt!()); } catch (e) { out.push((e as Error).constructor.name); }
m0.opt = () => 8;
out.push(m0.opt());

// an instance method assigned per instance in the constructor, different functions
class K { fn: () => string; constructor(i: number) { this.fn = i ? () => "one" : () => "zero"; } }
out.push(new K(0).fn(), new K(1).fn());
// Object.assign / spread copies onto an instance
class P { v(): string { return "proto"; } }
const pp = new P();
Object.assign(pp, { v() { return "assigned"; } });
out.push(pp.v());
// a getter that returns a function
class G { get cb(): () => string { return () => "from getter"; } }
out.push(new G().cb());
// a class expression chosen at run time
const Cls = dyn("a") === "a" ? class { id(): string { return "x"; } } : class { id(): string { return "y"; } };
out.push(new Cls().id());
console.log(out.join(" "));
