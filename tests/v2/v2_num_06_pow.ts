// Math.pow / ** fast paths (rt/tsn2.h tsn2_pow): exponent 0 of any base, 10 ** k for integer k from the table, and
// the neighbours that still go to the C library. Every result printed with its sign (Object.is) and all its digits.
export {};
function show(x: number): string { return Object.is(x, -0) ? "-0" : String(x); }
const bases = [10, -10, 0, -0, 1, -1, 2, 0.1, NaN, Infinity, -Infinity, 1e308];
const exps = [0, -0, 1, 2, 3, 0.5, -1, -2, 15, 16, 21, 22, 23, 24, 1.5, 22.5, NaN, Infinity, -Infinity];
let out: string[] = [];
function pw(a: number, b: number): number { return Math.pow(a, b); }
function op(a: number, b: number): number { return a ** b; }
for (const a of bases) for (const b of exps) out.push(show(pw(a, b)) + "|" + show(op(a, b)));
console.log(out.join(" "));
// colord's helper: digits defaults to 0
const round = (n: number, digits = 0, base = Math.pow(10, digits)) => Math.round(base * n) / base + 0;
let acc = 0;
for (let i = 0; i < 1000; i++) acc += round(i * 1.37, i % 4) + round(-i * 0.731);
console.log(acc, round(1.005, 2), round(-0.5), round(2.5), round(-2.5, 0));
