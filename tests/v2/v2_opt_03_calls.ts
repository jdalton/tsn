export {};
// direct calls with unboxed parameters/results; functions called with mixed types keep the generic representation
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
console.log(fib(20));
function both(x: any): any {
  return x + x;
}
console.log(both(2), both("ab"), both(true));
function isPos(n: number): boolean {
  return n > 0;
}
console.log(isPos(3), isPos(-3), isPos(0));
function opt(a: number, b?: number): string {
  return a + ":" + b;
}
console.log(opt(1), opt(1, 2));
// closures called by value and as callbacks
const add = (a: number, b: number) => a + b;
const sq = function (v: number) {
  return v * v;
};
console.log(add(2, 3), [1, 2, 3].map(sq).join(","), [1, 2, 3, 4].reduce(add, 0), [1, 2, 3].reduce((a, b) => a * b));
let calls = 0;
const fns = [() => ++calls, () => (calls += 10)];
for (let i = 0; i < fns.length; i++) fns[i]();
console.log(calls);
function mkAdder(k: number) {
  return (v: number) => v + k;
}
const add5 = mkAdder(5);
const addS = mkAdder(0.5);
console.log(add5(1), addS(1));
// a function escaping to a native callback gets anything as its arguments
function show(v: any, i: any) {
  return typeof v + i;
}
console.log(["a", 1, true].map(show).join(" "));
// a returned value read as a property of the result
function pair(a: number): { a: number; b: string } {
  return { a, b: "b" + a };
}
let tot = 0;
for (let i = 0; i < 10; i++) tot += pair(i).a;
console.log(tot, pair(3).b);
