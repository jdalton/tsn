// `a % b` of a fraction and an integer divisor (rt/tsn2_opt.h tsn2p_fmod: the quotient's integer part, an exact
// subtraction, one correction): every result with its sign and all digits against Node, the near-multiples where the
// rounded quotient is one too high, and the edges of the fast path's range (|a| < 2^52, |b| <= 2^31).
export {};
function show(x: number): string { return Object.is(x, -0) ? "-0" : String(x); }
function md(a: number, b: number): number { return a % b; }
const as = [0.5, -0.5, 1.25, -1.25, 359.99999999999994, 360.00000000000006, 719.9999999999999, -359.99999999999994, -720.0000000000001,
  123.456, -123.456, 1e-300, -1e-300, 5e-324, 0.1 + 0.2, 1e15 + 0.5, -(1e15 + 0.5), 2 ** 52 - 0.5, -(2 ** 52 - 0.5), 2 ** 52 + 2,
  4503599627370495.5, 1.7976931348623157e308, 2 ** 31 - 0.25, 6.000000000000001, 5.999999999999999, -5.999999999999999];
const bs = [360, -360, 6, 1, -1, 7, 3, 2147483648, -2147483648, 2147483647, 4294967296, 10];
const out: string[] = [];
for (const a of as) for (const b of bs) out.push(show(md(a, b)));
console.log(out.join(" "));
// hue normalisation as colord writes it
let h = -1000.5, acc = 0;
for (let i = 0; i < 4000; i++) { const x = (h % 360 + 360) % 360; acc += x; h += 0.731; }
console.log(acc, show(-0.5 % 1), show(-720.25 % 360), show(0.75 % 1));
