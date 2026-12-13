// instanceof and `new f()` read a function's `prototype` slot by its class (cached), and know when Symbol.hasInstance is
// Function.prototype's: every way that must change the answer between two checks of the same site
const out: unknown[] = [];
const check = (v: unknown, f: any) => { try { return v instanceof f; } catch (e) { return (e as Error).constructor.name; } };
const d = new Date(0);
class D2 extends Date {}
const d2 = new D2(5);
const plain = Object.create(Date.prototype);
for (let r = 0; r < 3; r++) out.push(check(d, Date), check(d2, Date), check(d2, D2), check(d, D2), check(plain, Date), check(1, Date), check({}, Date));
function F(this: any) { this.x = 1; }
const f1 = new (F as any)();
out.push(check(f1, F), check({}, F));
const oldP = (F as any).prototype;
(F as any).prototype = { y: 2 };
out.push(check(f1, F), check(Object.create((F as any).prototype), F));
(F as any).prototype = oldP;
out.push(check(f1, F));
class A {}
class B extends A {}
const b = new B();
out.push(check(b, A), check(b, B));
Object.defineProperty(A, Symbol.hasInstance, { value: (x: unknown) => x === 42, configurable: true });
out.push(check(b, A), check(42, A), check(b, B), check(42, B));
delete (A as any)[Symbol.hasInstance];
out.push(check(b, A), check(42, B));
const bound = (A as any).bind(null);
out.push(check(b, bound), check({}, bound));
Object.setPrototypeOf(B, Function.prototype);
out.push(check(b, B), check(42, B));
const P = new Proxy(A, {});
out.push(check(b, P));
out.push(check(b, {}), check(b, () => 1));
const ctor = d.constructor as DateConstructor;
const nd = new ctor(1234);
out.push(nd.getTime(), nd instanceof Date, Object.getPrototypeOf(new D2(1)) === D2.prototype);
function G() {}
const g = Reflect.construct(Date, [7], G);
out.push(g instanceof G, g instanceof Date, Object.getPrototypeOf(g) === G.prototype);
(G as any).prototype = Date.prototype;
const g2 = Reflect.construct(Date, [8], G);
out.push(Object.getPrototypeOf(g2) === Date.prototype);
console.log(out.join(","));
