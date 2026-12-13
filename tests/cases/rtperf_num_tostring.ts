// Number to string (Ryu in rt/tsn_dtoa.h + tsn_fmt_num formatting): shortest round-trip, the boundary between fixed and exponential forms (1e21, 1e-7),
// subnormals, the maximum value, integers above 2^53, negative numbers, byte-for-byte identical to Node.
let seed = 987654321;
function rnd(): number { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
const parts: string[] = [];
let h = 0;
for (let i = 0; i < 20000; i++) {
  const e = Math.floor(rnd() * 60) - 30;
  let x = rnd() * Math.pow(10, e);
  if (i % 3 === 0) x = Math.floor(rnd() * 100000) / (1 + Math.floor(rnd() * 1000));
  if (i % 7 === 0) x = -x;
  const s = String(x);
  for (let j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) % 1000000007;
  if (i % 500 === 0) parts.push(s);
}
console.log(h, parts.join(" "));
const fixed = [1e21, 999999999999999900000, 1e-7, 1e-6, 0.000001, 1.5e-7, 123e-20, 5e-324, 1.7976931348623157e308, 2 ** 53, 2 ** 53 + 2, 2 ** 64,
  0.1, 0.2, 0.1 + 0.2, -1.5, 100, 1e20, 1.25e20, 4.35, 0.5, 1 / 3, -0.000001234, 2 ** -1074, 2 ** -1022, 123456789012345680000, 1.2e-100, 5e-7, 2.5e+300];
console.log(fixed.map(x => String(x)).join(" "));
console.log(fixed.map(x => "" + x / 3).join(" "));
console.log(`${0.1 * 3} ${1e300 * 10} ${-1e-300 / 1e10} ${(97 % 89) / 4}`, JSON.stringify([0.1, 1e21, 1e-7, -2.5e-8]));
