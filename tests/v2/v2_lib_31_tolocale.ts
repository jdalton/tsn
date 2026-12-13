export {};
// x.toLocaleString() (no arguments): en-US number formatting, thousands separators, at most three decimal places (rounded from the shortest decimal spelling)
const xs: number[] = [0, -0, 1, -1, 42, 999, 1000, 1234.5, -1234.56789, 0.30000000000000004, 0.0005, 0.0015, 1.0005, -0.0001, 2.5e-7,
  999.9995, 999999.9996, 123456789, 123456789012345680000, 1e21, -1e21, 5e-324, 1.5e300, Infinity, -Infinity, NaN, 1e-7, 12.3456, 100.0004];
for (const x of xs) console.log(x, x.toLocaleString());
const tokens = { input: 15234, output: 987, cacheRead: 1200000 };
console.log(`Input: ${tokens.input.toLocaleString()} Output: ${tokens.output.toLocaleString()} Cached: ${tokens.cacheRead.toLocaleString()}`);
for (const x of [0.0004999, 2.0005, 1.0004999999, 9.9995, -9.9995, 0.0045, 1e-3, 123.4565, 99999.9999, 0.9995])
  console.log(x, x.toLocaleString(), x.toLocaleString("en-US"), x.toLocaleString("en"));
console.log([1234.5, null, 2, undefined, 1e6].toLocaleString(), [].toLocaleString(), [[1000, 2000], 3].toLocaleString());
console.log(({ toString() { return "TS"; } }).toLocaleString(), Object.prototype.toLocaleString.call(5), (12345678901234567890n).toLocaleString());
