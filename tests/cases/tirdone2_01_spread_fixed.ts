// bugs.md 12-04 (B, D): a spread argument lands on fixed parameters (CallDesc call_args_items), a spread with an effect runs once.
class Box {
  a = 0;
  b = 0;
  set(a: number, b: number) { this.a = a; this.b = b; }
  get(): [number, number] { return [this.a + 1, this.b + 2]; }
}
const x = new Box();
x.set(3, 4);
const y = new Box();
y.set(...x.get());
console.log(y.a, y.b);
function f(a: number, b: string, c?: number) { return a + b + c; }
const arr: [number, string] = [1, "x"];
console.log(f(...arr));
let n = 0;
function mk(): [number, string] { n++; return [n, "y"]; }
console.log(f(...mk()), n);
const xs: [number, number, number] = [7, 8, 9];
function g(p: number, q: number, r?: number) { return p * q + (r ?? 0); }
console.log(g(...xs));
