export {};
// AGO hints (main.tsn-hints): speculation only — the hinted clone runs when the arguments have the hinted kinds, the
// function's own body otherwise; a wrong hint changes nothing but speed
function scale(x: any, k: number): any {
  let r = x;
  for (let i = 0; i < k; i++) r = r + x;
  return r;
}
let t = 0;
for (let i = 0; i < 1000; i++) t += scale(i, 3);
console.log(t, scale("ab", 2), scale(true, 1));
// a hint that is wrong for every call: the generic body runs
function wrong(v: any): any {
  return v + 1;
}
console.log(wrong(1), wrong(2.5));
// a hint the analysis already proves: not needed
function proven(n: number): number {
  return n * 2;
}
console.log(proven(21));
