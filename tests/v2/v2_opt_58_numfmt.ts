export {};
// Number::toString: the shortest digits that read back, the closest of those
const xs: number[] = [0.1, 0.2, 0.1 + 0.2, 1 / 3, 2 / 3, 1e21, 1e20, 123456789012345680000, 1e-6, 1e-7, 1.5e-7, 5e-324, 1e-323, 1.7976931348623157e308, 2.2250738585072014e-308, 2.225073858507201e-308,
  9007199254740992, 9007199254740993, 9007199254740994, 1.8014398509481984e16, 4.35, 4.349999999999999, 100.25, 1e300, 1.2e300, 123e-20, 2 ** -24, 2 ** -25, 2 ** 60, 2 ** 63, 2 ** 64, 2 ** 70, 2 ** 100, 2 ** -1074, 2 ** -1022, 2 ** 1023, 5e-7, 0.000001234, 0.0000001234,
  4503599627370496.5, 4503599627370497.5, 9007199254740991, 0.30000000000000004, 1e23, 8.41e21, 9.5367431640625e-7, 2 ** -44, 299792458e3, 1.0000000000000002, 0.9999999999999999, 12345.678, 1e15 + 0.5, 4294967296.5, Math.PI, Math.E, 2e-7, 33e-44, NaN, Infinity, 0, -0];
const out: string[] = [];
for (const x of xs) { out.push(String(x), String(-x), x.toString(), `${x / 3}`, JSON.stringify(x * 7), x.toExponential(), x.toPrecision(5), Number(String(x)) === x ? "rt" : String(x !== x)); }
let s = 1; for (let i = 0; i < 800; i++) { s = (s * 1103515245 + 12345) % 2147483648; const e = (s % 600) - 300; const v = (s / 2147483648 + i) * Math.pow(10, e); if (Number(String(v)) !== v) out.push("bad " + v); if (i % 20 === 0) out.push(String(v)); }
for (let e = -1074; e < 1024; e += 13) out.push(String(2 ** e));
console.log(out.join(" "));
