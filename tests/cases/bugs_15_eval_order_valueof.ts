// docs/bugs.md (12-04, latent): implicit conversions (+a, a < b, a * 2) call user valueOf: the evaluation-order side must count them as effects.
class V {
  n: number; tag: string;
  constructor(n: number, tag: string) { this.n = n; this.tag = tag; }
  valueOf(): number { console.log("valueOf", this.tag); return this.n; }
}
const a = new V(1, "a"), b = new V(2, "b"), c = new V(3, "c");
function two(x: number, y: number): number { return x * 10 + y; }

console.log(two(+a, +b));
console.log(two(+c, +a), "" + a + b);
function s2(x: string, y: string): string { return x + "|" + y; }
console.log(s2(`${a}`, `${b}`), s2("" + c, "" + a));
