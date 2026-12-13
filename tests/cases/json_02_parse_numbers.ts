// Testing JSON.parse number boundaries: large numbers, fractions, exponents, -0, out-of-range, and how they are written when output again.
const texts: string[] = [
  "0", "-0", "0.0", "-0.0", "0e0", "-0e-0",
  "1", "10", "100", "1000000", "123456789", "9007199254740991", "9007199254740992", "9007199254740993",
  "123456789012345678901234567890", "1e21", "1e20", "999999999999999999999", "1.5e300", "1.7976931348623157e308", "1.7976931348623159e308",
  "1e309", "-1e309", "5e-324", "4.9e-324", "2e-324", "1e-400", "2.2250738585072014e-308",
  "0.1", "0.2", "0.30000000000000004", "0.000001", "0.0000001", "1e-7", "1.0", "1.50", "100e-2", "1E+2", "1e+2", "1E2",
  "3.141592653589793", "2.718281828459045", "1.4142135623730951", "0.3333333333333333", "123.456e5", "-123.456E-5",
  "4294967295", "4294967296", "-2147483648", "2147483647", "0.5", "-0.5", "1e0", "12345678901234567890",
];
for (const t of texts) {
  const v: number = JSON.parse(t);
  console.log(t, "=>", v, JSON.stringify(v), String(v));
}

const negZero: number = JSON.parse("-0");
console.log(negZero === 0, 1 / negZero, negZero, JSON.stringify(negZero), JSON.stringify([negZero]));

const sum: number = (JSON.parse("0.1") as number) + (JSON.parse("0.2") as number);
console.log(sum, sum === 0.3, JSON.stringify(sum));

const big: number = JSON.parse("1e400");
console.log(big, big === Infinity, JSON.stringify(big), JSON.stringify({ big: big, small: -big }));

const list: number[] = JSON.parse("[1, 2.5, -3e2, 4E-1, 0, -0, 1e21, 1e-7]");
console.log(list.length, list.join(" "), JSON.stringify(list));
let acc = 0;
for (const x of list) acc += x;
console.log(acc);
