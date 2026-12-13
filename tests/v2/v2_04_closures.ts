export {};
function counter(start: number) {
  let n = start;
  return () => ++n;
}
const c1 = counter(10), c2 = counter(100);
c1(); c1();
console.log(c1(), c2(), typeof c1, c1);
function apply(f: (x: number) => number, v: number): number { return f(v); }
const double = (x: number) => x * 2;
console.log(apply(double, 21), apply(function (x) { return x + 1; }, 1), apply);
let acc = 0;
for (let i = 0; i < 3; i++) {
  const f = () => i * 10;
  acc += f();
}
console.log(acc);
function outer() {
  let a = 1;
  function inner() { return a + b; }
  let b = 2;
  a = 5;
  return inner();
}
console.log(outer());
const mk = (k: string) => (s: string) => k + ":" + s;
console.log(mk("a")("b"), { f: () => 1 }, { g: function () {} });
let memo = 0;
const bump = () => { memo += 2; return memo; };
bump(); bump();
console.log(memo, bump === bump, counter(0) === counter(0));
