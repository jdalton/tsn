// The "does not throw" judgment must account for the places that silently call into user code: getters read through an interface, valueOf / toString (+v, template literals), methods overridden by subclasses, and function variables that have been reassigned.
// Previously it only looked at the syntax: areaOf / twice / show were treated as non-throwing, so the exception flag was not checked after the call and a 0 / <> was printed first before being caught (silently miscompiled).
interface Shape { readonly area: number }
class Bad implements Shape { get area(): number { throw new Error("x"); } }
class Good implements Shape { get area(): number { return 2; } }
function areaOf(s: Shape): number { return s.area; }
function run(s: Shape): void {
  try { console.log(areaOf(s)); } catch (e) { console.log("caught getter"); }
}
run(new Good()); run(new Bad());
class V {
  n: number;
  constructor(n: number) { this.n = n; }
  valueOf(): number { if (this.n < 0) throw new Error("neg"); return this.n; }
  toString(): string { if (this.n < 0) throw new Error("negs"); return "V" + this.n; }
}
function twice(v: V): number { return +v * 2; }
function show(v: V): string { return `<${v}>`; }
function run2(v: V): void {
  try { console.log(twice(v)); } catch (e) { console.log("caught valueOf"); }
  try { console.log(show(v)); } catch (e) { console.log("caught toString"); }
}
run2(new V(3)); run2(new V(-1));
class Base { m(): number { return 1; } }
class Derived extends Base { m(): number { throw new Error("d"); } }
function callM(b: Base): number { return b.m(); }
function run3(b: Base): void {
  try { console.log(callM(b)); } catch (e) { console.log("caught override"); }
}
run3(new Base()); run3(new Derived());
let fv = (): number => 1;
function callF(): number { return fv(); }
function run4(): void {
  try { console.log(callF()); } catch (e) { console.log("caught reassigned"); }
}
run4(); fv = (): number => { throw new Error("r"); }; run4();
console.log("done");
