// Constructor functions: the keys their body stores into `this` before anything can see the object (an argument check that
// only throws does not end that prefix) are own data properties of every instance, so a read of one never looks at the
// prototype chain — unless a setter or a read-only key on the chain took the store. A typed array read / written through
// such a field by an index that is a double (`this.data[r * this.size + c]`) tests the index at run time.
export {};
function Grid(this: any, size: number) {
  if (!size || size < 1) throw new Error("size must be positive");
  this.size = size;
  this.data = new Uint8Array(size * size);
}
Grid.prototype.get = function (this: any, r: number, c: number) { return this.data[r * this.size + c]; };
Grid.prototype.set = function (this: any, r: number, c: number, v: number) { this.data[r * this.size + c] = v; };
const G: any = Grid;
function fill(g: any, n: number) { for (let r = 0; r < g.size; r++) for (let c = 0; c < g.size; c++) g.set(r, c, (r * n + c) % 3); }
function sum(g: any) { let s = 0; for (let r = 0; r < g.size; r++) for (let c = 0; c < g.size; c++) s += g.get(r, c); return s; }
const a = new G(7), b = new G(3);
fill(a, 5); fill(b, 2);
console.log("sums", sum(a), sum(b), a.size, b.size);
try { new G(0); } catch (e) { console.log("check", (e as Error).message); }
// fractional, negative, NaN and huge indices: undefined on reads, nothing on writes
const half = 0.5, neg = -1;
console.log("odd", a.data[1 + half], a.data[neg], a.data[NaN as any], a.data[2 ** 60], a.data[a.size * a.size]);
a.data[1 + half] = 9; a.data[neg] = 9; a.data[NaN as any] = 9; a.data[2 ** 60] = 9;
console.log("after", sum(a), Object.keys(a.data).length);
// a setter on the prototype takes the prefix's store: no own property, the getter answers
function Box(this: any, v: number) { this.v = v; this.w = v * 2; }
let stored = 0;
Object.defineProperty(Box.prototype, "v", { get() { return 100 + stored; }, set(x: number) { stored = x; }, configurable: true });
const B: any = Box;
const bx = new B(4);
console.log("setter", bx.v, bx.w, Object.keys(bx).join(","), stored);
// a read-only key on the prototype: the store throws (module code is strict); no instance comes out
function Ro(this: any) { this.k = 1; this.m = 2; }
Object.defineProperty(Ro.prototype, "k", { value: 7, writable: false });
try { const ro = new (Ro as any)(); console.log("readonly", ro.k, ro.m); } catch (e) { console.log("readonly", (e as Error).constructor.name); }
// a key deleted later: the chain is consulted again
function P(this: any, x: number) { this.x = x; this.y = x + 1; }
P.prototype.x = "proto-x";
const p1 = new (P as any)(3), p2 = new (P as any)(4);
delete p1.x;
console.log("deleted", p1.x, p2.x, p1.y);
// the check arm reads `this` or throws it: the prefix ends there
let leaked: any = null;
function Leak(this: any, n: number) {
  if (n < 0) { leaked = this; throw new Error("neg"); }
  this.n = n;
}
Leak.prototype.n = "from-proto";
try { new (Leak as any)(-1); } catch (e) { console.log("leak", (e as Error).message, leaked.n); }
console.log("leak2", new (Leak as any)(5).n);
function Thrower(this: any, n: number) { if (n < 0) throw this; this.n = n; }
Thrower.prototype.n = "proto-n";
try { new (Thrower as any)(-1); } catch (e) { console.log("thrown", (e as any).n); }
// F.prototype replaced by an object with an accessor before the instances are made
function Q(this: any, z: number) { this.z = z; }
Q.prototype = { get z(): any { return "acc"; }, set z(_v: any) {} };
console.log("replaced", new (Q as any)(1).z);
