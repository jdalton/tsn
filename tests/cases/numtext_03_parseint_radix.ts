// parseInt(s, radix): when radix is 0 / omitted, the 0x prefix is recognized; with radix 16 the 0x prefix is also allowed;
// radix outside 2..36 gives NaN; sign; takes only the parsable prefix; the fractional part is truncated.
const inputs: string[] = [
  "10", "0x10", "0X10", "0x", "0b11", "0o17", " 12 ", "\t\n-12", "+12", "-12",
  "12.9", "zz", "ff", "FF", "1e3", "", "   ", "-0", "0x1p3", "999999999999999999999",
];
const radixes: number[] = [0, 2, 8, 10, 16, 36];
for (const s of inputs) {
  let line = "[" + JSON.stringify(s) + "]";
  for (const r of radixes) line += " " + r + "=" + String(parseInt(s, r));
  line += " none=" + String(parseInt(s));
  console.log(line);
}

// radix out of range, fractions, NaN, negatives: none are in 2..36
const odd: number[] = [1, 37, -1, 2.9, 16.9, NaN, 36.5, 0.5, 100];
for (const r of odd) console.log("radix " + String(r) + " => " + String(parseInt("123", r)));

// Combinations of prefixes and signs
const combos: string[] = ["0x1f", "-0x1f", "+0x1f", " -0X1F ", "0xff", "-0xff", "0x-1f", "0xg", "0x f"];
for (const s of combos) {
  console.log("combo " + JSON.stringify(s) + " r16=" + String(parseInt(s, 16)) + " r0=" + String(parseInt(s, 0)) + " r10=" + String(parseInt(s, 10)));
}

// Number.parseInt and the global parseInt are the same
console.log("static " + String(Number.parseInt(" 42px", 10)) + " " + String(Number.parseInt("0b11", 0)));

// The computed value is used in computation
let sum = 0;
for (const s of ["10", "0x10", "-0b1", " 7px"]) sum += parseInt(s, 0);
console.log("sum " + sum);
