// TIR L1 (operators as nodes): the operand of void / typeof / instanceof with a known answer, and both sides of arr.length = n,
// still run exactly once and in source order.
const log: string[] = [];
function num(tag: string, v: number): number {
  log.push(tag);
  return v;
}
function arr(tag: string, a: number[]): number[] {
  log.push(tag);
  return a;
}
const xs = [1, 2, 3, 4, 5];
console.log((arr("a", xs).length = num("n", 2)), xs.length, xs.join(","));
console.log((arr("a2", xs).length = num("n2", 4)), xs.length, xs[3]);
console.log(void num("v", 1));
console.log(typeof num("t", 1));
function maybe(tag: string, k: number): string | undefined {
  log.push(tag);
  return k > 0 ? "s" : undefined;
}
console.log(typeof maybe("m1", 1), typeof maybe("m0", 0));
function opt(tag: string, k: number): number[] | null {
  log.push(tag);
  return k > 0 ? [k] : null;
}
console.log(arr("i", xs) instanceof Array, opt("o1", 1) instanceof Array, opt("o0", 0) instanceof Array);
let i = 3;
let hits = 0;
while (--i) hits++;
console.log(hits, i);
console.log(log.join(" "));
