export {};
// Math.floor / max / min / round ... called with numbers, where the method is loaded before the arguments are read (a captured
// variable the closure also writes: OOp::CallMF), and through the site's cache (OOp::CallM). The built-in runs inline; a
// replaced Math function, non-number arguments, NaN and -0 take the general call.
let pos = 0;
const bump = () => pos++;
function scan(n: number): number {
  let acc = 0;
  for (let i = 0; i < n; i++) {
    bump();
    acc += Math.floor(pos / 3) + Math.max(pos, 7) + Math.min(pos, 4) + Math.round(pos / 2) + Math.abs(-pos) + Math.ceil(pos / 5);
    acc += Math.trunc(-pos / 4) + Math.sign(pos - 10) + Math.imul(pos, 3) + Math.clz32(pos);
  }
  return acc;
}
console.log(scan(20));
console.log(Object.is(Math.max(-0, 0), 0), Object.is(Math.min(0, -0), -0), Math.max(NaN, 1), Math.min(1, NaN));
const strs: any[] = ["3.7", "x", null, undefined, true, { valueOf: () => 2.5 }];
for (const s of strs) console.log(Math.floor(s), Math.max(s, 1), Math.round(s));
// replaced after being used: every later call runs the replacement
const orig = Math.floor;
(Math as any).floor = (x: number) => -1000 - x;
console.log(scan(3));
(Math as any).floor = orig;
(Math as any).max = function (a: number, b: number) { return a * 100 + b; };
console.log(scan(2));
