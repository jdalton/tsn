// delete of an optional chain (tough-cookie MemoryCookieStore.removeCookie): a short-circuit gives true and deletes nothing
const idx: any = { a: { b: { c: 1, d: 2 } } };
console.log(delete idx["a"]?.["b"]?.["c"], delete idx["x"]?.["y"]?.["z"], delete idx.a?.q, delete idx?.a.b.d, delete idx.nope?.x.y.z);
console.log(JSON.stringify(idx));
let evals = 0;
const key = () => { evals++; return "k"; };
const nul: any = null, o2: any = { k: 1, f() { return this; } };
console.log(delete nul?.[key()], evals, delete o2?.[key()], evals, JSON.stringify(o2), delete o2.f?.().f, typeof o2.f);
try { delete idx.a?.zz.y; console.log("no throw"); } catch (e: any) { console.log(e instanceof TypeError); }

// a `debugger` statement does nothing without a debugger attached (recast lib/printer.js)
function check(x: number): number { if (x < 0) { debugger; } return x + 1; }
console.log(check(1), check(-1));

// a module-level function that uses a `var` declared inside a block / loop / try of the module's top level (lie, node-forge)
if (typeof Math !== "undefined") { var UNHANDLED = ["UNHANDLED"]; }
function P(this: any) { this.handled = UNHANDLED; }
console.log(new (P as any)().handled[0]);
for (var li = 0, lsum = 0; li < 3; li++) { var last = li * 2; lsum += last; }
function readLoop(): string { return li + "," + lsum + "," + last; }
console.log(readLoop());
try { var tv: any = "try"; throw 1; } catch { var cv: any = "catch"; }
const arrowReads = () => tv + cv;
class UsesVar { m(): string { return tv + "/" + notSet; } }
if (Math.abs(0) > 1) { var notSet: any = 1; }
console.log(arrowReads(), new UsesVar().m());
function writes(): void { counter++; }
{ var counter = 10; }
writes(); writes();
console.log(counter);
for (var fk in { p: 1, q: 2 }) {}
for (var fv of [7, 8]) {}
function heads(): string { return fk + fv; }
console.log(heads());
