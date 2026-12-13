// Two escape rules (predict.rs array_native, predict_inh.rs global_absent):
// - `a.fill(v)` / `a.fill(v, i, j)` with primitive bounds stores v in the array, and `a.reverse()` moves its elements: the
//   array and v stay where they are (a table `new Array(n).fill(this.ZERO)` of points does not escape the points);
// - a free name that nothing defines (no runtime global, no string of the program names it, no write the solve sees) has
//   no value: `typeof define === "function" && define([], () => lib)` (an AMD probe) hands nothing to unknown code.
// The cases where the name is defined after all (by name, by defineProperty with a constant) must call it; a computed
// key: v2_opt_141.
class F {
  constructor(readonly p: number) {}
  mul(a: number, b: number): number {
    return (a * b) % this.p;
  }
}
class Pt {
  constructor(readonly fp: F, readonly x: number) {}
  add(o: Pt): Pt {
    return new Pt(this.fp, (this.x + o.x) % this.fp.p);
  }
}
const fp = new F(101);
const ZERO = new Pt(fp, 0);
function table(p: Pt, n: number): Pt[] {
  const t: Pt[] = new Array<Pt>(n).fill(ZERO);
  for (let i = 1; i < n; i++) t[i] = t[i - 1].add(p);
  return t;
}
const t = table(new Pt(fp, 7), 8);
console.log(t.map((q) => q.x).join(","), fp.mul(9, 12));
const r = t.slice().reverse();
console.log(r[0].x, r[7].x, t[0].x);
const part = new Array<Pt | number>(5).fill(0).fill(ZERO, 1, 3);
console.log(part.map((q) => (typeof q === "number" ? q : "P" + q.x)).join(" "));
let conv = 0;
const lazy = { valueOf() { conv++; return 2; } };
const viaObj = [1, 2, 3, 4].fill(9, lazy as any);
console.log(viaObj.join(","), conv);
const frozen = Object.freeze([1, 2, 3]);
try {
  (frozen as number[]).fill(0);
} catch (e) {
  console.log((e as Error).constructor.name);
}

// an AMD / UMD probe: `define` exists nowhere
const lib = { name: "lib", run: (x: number) => x * 2 };
declare const define: any;
if (typeof define === "function" && define.amd) define([], () => lib);
console.log(typeof define, lib.run(21));
declare const notThere: any;
try {
  notThere(lib);
} catch (e) {
  console.log((e as Error).constructor.name, (e as Error).message);
}
// defined by name on the global object, then probed and called
// (each one replaces `lib.run`: a call the solve took as direct would print the old result)
(globalThis as any).byName = (o: typeof lib) => ((o.run = (x: number) => x * 3), "byName saw " + o.name);
declare const byName: any;
if (typeof byName === "function") console.log(byName(lib), lib.run(1));
// defined through Object.defineProperty with a key from a string of the program
const dk = "viaDefine";
Object.defineProperty(globalThis, dk, { value: (o: typeof lib) => ((o.run = (x: number) => x * 5), "defined saw " + o.name), configurable: true });
declare const viaDefine: any;
if (typeof viaDefine === "function") console.log(viaDefine(lib), lib.run(1));
