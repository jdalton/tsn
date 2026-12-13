// Math.round (rt/tsn2_lib.h tsn2_round, inline in the int32 range): -0, halves, the largest double below 0.5, the int32
// boundaries, large and non-finite values.
const xs = [0, -0, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 0.49999999999999994, -0.49999999999999994, -0.4, 0.4, 3, -3,
  2147483647.5, 2147483648.4, -2147483648.5, -2147483649.5, 2147483646.5, 4503599627370495.5, 4503599627370497,
  -4503599627370495.5, 1e300, -1e-300, NaN, Infinity, -Infinity, 123.456, -123.5, -123.51];
const out: string[] = [];
for (const x of xs) {
  const r = Math.round(x);
  out.push(Object.is(r, -0) ? "-0" : String(r));
}
console.log(out.join(" "));
let s = 0;
for (let i = -1000; i < 1000; i++) s += Math.round(i / 7) * (i & 3);
console.log(s);
