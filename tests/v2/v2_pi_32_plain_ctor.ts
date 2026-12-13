export {};
// functions used as constructors though they use neither `this` nor new.target; their length and name; `new` in stacks
function Plain(a: number, b?: number) { if (a > 5) return { made: a, b }; }
function Rest(...xs: number[]) { xs.push(1); }
function Def(a: number, b = 2, c?: number) {}
const P: any = Plain, R: any = Rest, D: any = Def;
const p = new P(1);
console.log(p instanceof P, Object.getPrototypeOf(p) === P.prototype, p.constructor === P, new P(7, 8));
P.prototype.hi = function () { return "hi " + (this instanceof P); };
console.log(p.hi(), new R(1, 2, 3), new D());
console.log(P.length, P.name, R.length, D.length, ((a: number, b: number) => a).length, (function* (a: any) {}).length);
class Sub extends (P as { new (a: number): { made?: number } }) { z = 1; }
const s = new Sub(3);
console.log(s, s instanceof P, s instanceof Sub, new Sub(9));
console.log(Reflect.construct(P, [2], R) instanceof R);
function Boom(d: number): void { if (d > 0) throw new Error("boom"); }
const B: any = Boom;
try { new B(1); } catch (e) { console.log(String((e as Error).stack).split("\n")[1].trim().split(" ").slice(0, 3).join(" ")); }
try { B(1); } catch (e) { console.log(String((e as Error).stack).split("\n")[1].trim().split(" ").slice(0, 2).join(" ")); }
const made = [1, 2, 3].map((x) => function (y: number) { return x + y; });
console.log(made.map((f) => f(1)), made[0].length, made[0].name, typeof new (made[0] as any)(1));
const arrow: any = () => 1;
try { new arrow(); } catch (e) { console.log((e as Error).message); }
// a method called once, through the class the compiler expects and through another object
class A { m(x: number, y?: number) { return [x, y]; } }
function pick(n: number): A { return n ? new A() : ({ m: (...a: any[]) => a } as any); }
console.log(pick(1).m(1), pick(0).m(1), pick(0).m(1, 2));
