// An interface's optional method `c.f?.()`: some classes implement it, some do not, and object literals may not have it either (htmlparser2's cbs.isCurrentNodeForeign?.())
interface Cb { a(): number; f?(): boolean; g?(x: number): number }
class X implements Cb { k = 10; a() { return 1; } f() { return this.k > 5; } g(x: number) { return x * this.k; } }
class Y implements Cb { a() { return 2; } }
function t(c: Cb) { return c.a() + ":" + (c.f?.() ?? "none") + ":" + (c.g?.(4) ?? -1); }
const lit: Cb = { a: () => 3 };
const lit2: Cb = { a: () => 4, f: () => false };
console.log(t(new X()), t(new Y()), t(lit), t(lit2));
