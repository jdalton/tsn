// x.toLocaleString() (no arguments): en-US number formatting, thousands separators, at most three decimal places (rounded from the shortest decimal spelling)
const xs: number[] = [0, -0, 1, -1, 42, 999, 1000, 1234.5, -1234.56789, 0.30000000000000004, 0.0005, 0.0015, 1.0005, -0.0001, 2.5e-7,
  999.9995, 999999.9996, 123456789, 123456789012345680000, 1e21, -1e21, 5e-324, 1.5e300, Infinity, -Infinity, NaN, 1e-7, 12.3456, 100.0004];
for (const x of xs) console.log(x, x.toLocaleString());
const tokens = { input: 15234, output: 987, cacheRead: 1200000 };
console.log(`Input: ${tokens.input.toLocaleString()} Output: ${tokens.output.toLocaleString()} Cached: ${tokens.cacheRead.toLocaleString()}`);
