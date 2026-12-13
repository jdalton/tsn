export {};
// base class prototypes inherit from Object.prototype; shorthand members of assignment patterns
class A { x = 1; m() {} }
const a: any = new A();
console.log("toString" in a, "m" in a, Object.getPrototypeOf(Object.getPrototypeOf(a)) === Object.prototype, String(a), a.hasOwnProperty("x"), `${a}`, a + "");
console.log(a, [a], { a });
let m = 0, n = 0;
({ m, n } = { m: 3, n: 4 });
let q = 1; ({ q = 9 } = {} as { q?: number });
console.log(m, n, q);
