// Bug: parameters of type never / undefined / null generate void parameters (does not compile to C); returning a never call drops the call and halts directly; a never call in a value position (right-hand side of ??, in a ternary) does not compile to C.
function msg(e: unknown): string { return e instanceof Error ? e.message : "?"; }
// (b) The parameter type is never.
function assertNever(v: never, ctx: string): never { throw new Error("unexpected " + ctx); }
type S = { kind: "a" } | { kind: "b" };
function f(s: S): number {
  switch (s.kind) { case "a": return 1; case "b": return 2; default: return assertNever(s, "?"); }
}
console.log(f({ kind: "a" }), f({ kind: "b" }));
// Returning a never call: it must actually call (throw), not halt.
function fail(m: string): never { throw new Error(m); }
function check(x: number): number {
  if (x < 0) return fail("negative " + x);
  return x * 2;
}
try { console.log(check(2)); console.log(check(-1)); } catch (e) { console.log("caught " + msg(e)); }
// A never call as an expression statement, on the right of ??, in a ternary.
function need(x: number | undefined): number { return x ?? fail("missing"); }
try { console.log(need(3)); console.log(need(undefined)); } catch (e) { console.log("caught " + msg(e)); }
function pick(ok: boolean): string { return ok ? "fine" : fail("not ok"); }
try { console.log(pick(true)); console.log(pick(false)); } catch (e) { console.log("caught " + msg(e)); }
// Parameters of undefined / null / void type.
function u1(a: undefined, b: number): number { return b + 1; }
function u2(a: null, b: string): string { return b + (a === null); }
function u3(a: void, b: number): number { return b; }
console.log(u1(undefined, 1), u2(null, "x"), u3(undefined, 5));
let n = 0;
function eff(): undefined { n += 1; return undefined; }
console.log(u1(eff(), 2), n);
// The callback's parameter is never / undefined.
const cb = (v: undefined, k: number): number => k * 2;
console.log(cb(undefined, 4));
function apply(g: (a: null, b: number) => number): number { return g(null, 7); }
console.log(apply((a: null, b: number) => b + 1));
// Method parameters.
class C {
  m(a: undefined, b: number): number { return b; }
  static s(a: null): string { return "s"; }
  tag: string;
  constructor(a: undefined, tag: string, b: null) { this.tag = tag; }
}
console.log(new C(undefined, "t", null).m(undefined, 9), C.s(null));
