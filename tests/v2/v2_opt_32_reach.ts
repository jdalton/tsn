export {};
// Round 5 (w173): code the solver proves unreachable becomes a loud trap under TSN_V2_OPT=proofs (never-called functions
// get no body). Each case below runs code the solve must see as reached: a wrong "never runs" aborts the program.
// a derived class without a constructor: the runtime's super(...args) runs the parent constructors
class A0 {
  a: number;
  constructor(x: number) { this.a = x * 2; }
}
class A1 extends A0 { b = this.a + 1; }
class A2 extends A1 { c = this.b + 1; }
const a2 = new A2(5);
console.log(a2.a, a2.b, a2.c);
// a parent constructor that uses new.target (not modeled: the construct escapes)
class N0 { tag: string; constructor() { this.tag = new.target === N1 ? "n1" : "other"; } }
class N1 extends N0 {}
console.log(new N1().tag, new N0().tag);
// methods and properties of bigint, number, boolean and string receivers
const big = BigInt(7) * 6n;
console.log(big.toString(16), big.toLocaleString(), (big as any).constructor === BigInt, (big as any)["toString"]());
const nb: (number | bigint)[] = [3, 4n];
for (const v of nb) console.log(v.toString(), typeof v);
console.log((true).toString(), (2.5).toFixed(2), "ab".at(-1));
// a function reached only through a callback the runtime calls
function viaSort(x: number, y: number): number { return y - x; }
console.log([1, 3, 2].sort(viaSort).join());
// a function never called is never run (no output from it)
function never(): void { console.log("never"); }
if (big < 0n) never();
// code after an always-throwing call
function boom(): never { throw new Error("boom"); }
try {
  boom();
  console.log("after boom");
} catch (e) {
  console.log("caught", (e as Error).message);
}
