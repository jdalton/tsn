// Method calls on constructor-function instances (`F.prototype.m = function () {...}`, `new F`, `o.m(...)`): the solve
// knows the one function a call finds, but the key may still be missing when the call runs (a TypeError) or the program
// may replace it later; the call is copied behind a test of the loaded method, and anything else takes the generic call.
export {};
function Grid(this: any, n: number) { this.n = n; this.d = new Uint8Array(n * n); }
const G: any = Grid;
// an instance made before its methods exist: the call throws
const early = new G(2);
try { early.get(0, 0); } catch (e) { console.log("early", (e as Error).constructor.name); }
Grid.prototype.get = function (this: any, r: number, c: number) { return this.d[r * this.n + c]; };
Grid.prototype.set = function (this: any, r: number, c: number, v: number) { this.d[r * this.n + c] = v; };
function fill(g: any) { for (let r = 0; r < g.n; r++) for (let c = 0; c < g.n; c++) g.set(r, c, (r * 7 + c * 3) % 2); }
function sum(g: any) { let s = 0; for (let r = 0; r < g.n; r++) for (let c = 0; c < g.n; c++) s += g.get(r, c) + g.get(c, r); return s; }
const a = new G(9);
fill(a);
console.log("sum", sum(a), sum(early));
// the program replaces a method: every call after that finds the new one
Grid.prototype.get = function (this: any, r: number, c: number) { return 2 * this.d[r * this.n + c]; };
console.log("replaced", sum(a));
// an own property shadows the prototype's (another constructor: `delete` hands its instances to unknown code)
function Cell(this: any, v: number) { this.v = v; }
Cell.prototype.get = function (this: any) { return this.v; };
const C: any = Cell;
const c1 = new C(4), c2 = new C(5);
let u = 0;
for (let i = 0; i < 3; i++) u += c1.get() + c2.get();
c1.get = function () { return 100; };
for (let i = 0; i < 3; i++) u += c1.get() + c2.get();
delete c1.get;
console.log("own", u, c1.get(), c2.get());
// `F.prototype` assigned another object: instances made after it use it
function Box(this: any, v: number) { this.v = v; }
const B: any = Box;
const b0 = new B(1);
Box.prototype.val = function (this: any) { return this.v; };
Box.prototype = { val: function (this: any) { return -this.v; } } as any;
const b1 = new B(2);
function both(x: any, y: any) { let t = 0; for (let i = 0; i < 4; i++) t += x.val() + y.val(); return t; }
console.log("proto", both(b0, b1), both(b1, b1), b0.val(), b1.val());
