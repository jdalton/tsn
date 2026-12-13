export {};
// Math.floor / ceil / round / trunc / min / max: integers, halves, signs of zero, large numbers, NaN
const show = (x: number): string => (Object.is(x, -0) ? "-0" : String(x));
const xs: any[] = [0, -0, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 0.49999999999999994, -0.49999999999999994, -0.5000000000000001, 1e-20, -1e-20, 0.9999999999999999,
  -0.9999999999999999, 2147483647.5, -2147483647.5, 2147483648, -2147483648, -2147483648.5, 2147483648.5, 4294967295.7, 4503599627370495.5, -4503599627370495.5,
  4503599627370496, 9007199254740991, -9007199254740993, 1e300, -1e300, Infinity, -Infinity, NaN, 5e-324, -5e-324, "3.7", "x", null, undefined, true, [2.5]];
const M: any = Math;
for (const f of ["floor", "ceil", "round", "trunc"]) console.log(f, xs.map((x) => show(M[f](x))).join(" "));
for (const a of [0, -0, 1, -1, NaN, Infinity, "2", null, undefined] as any[]) {
  console.log(show(a), ([0, -0, 1, 1.5, -Infinity, NaN, "0"] as any[]).map((b) => show(Math.min(a, b)) + "/" + show(Math.max(a, b))).join(" "));
}
console.log(Math.min(), Math.max(), show(Math.max(-0)), Math.max(1, 2, 3), Math.min(3, 2, NaN));
let h = 0;
for (let i = -4000; i < 4000; i++) { const x = i / 8; h = (h * 31 + Math.round(x) * 7 + Math.floor(x) * 3 + Math.ceil(x) + Math.max(x, 3) - Math.min(x, -3)) % 1000003; }
console.log(h);
for (const bad of [Symbol("s"), 1n, { valueOf() { throw new Error("v"); } }] as any[]) { try { Math.max(1, bad); } catch (e: any) { console.log(e.name); } }
const was = Math.round;
Math.round = (x: number) => x * 2;
console.log(Math.round(4.2));
Math.round = was;
console.log(Math.round(4.2));
