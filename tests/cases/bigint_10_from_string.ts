// BigInt(string): decimal, 0x / 0o / 0b, surrounding whitespace; invalid ones throw SyntaxError.
console.log(BigInt("0"), BigInt("123"), BigInt("-123"), BigInt("+123"), BigInt("000123"), BigInt("-0"));
console.log(BigInt("0xff"), BigInt("0XFF"), BigInt("0o17"), BigInt("0b1010"), BigInt("0xdeadbeefdeadbeefdeadbeef"));
console.log(BigInt(""), BigInt("  "), BigInt("  42  "), BigInt("\n7\t"));
console.log(BigInt("123456789012345678901234567890123456789012345678901234567890"));
console.log(BigInt("-99999999999999999999999999999999"));
console.log(BigInt("2305843009213693951"), BigInt("2305843009213693952"), BigInt("-2305843009213693952"), BigInt("-2305843009213693953"));
console.log(BigInt("9223372036854775807"), BigInt("9223372036854775808"), BigInt("18446744073709551615"), BigInt("18446744073709551616"));
function tryBig(s: string): string {
  try {
    return String(BigInt(s));
  } catch (e) {
    if (e instanceof SyntaxError) return `${e.name}: ${e.message}`;
    return "?";
  }
}
const bad = ["abc", "1.5", "1e3", "12n", "0x", "-0x1", "+0b1", "1 2", "--1", "+", "-", "0xg", "0b2", "0o8", "1_000", "Infinity"];
for (const s of bad) console.log(tryBig(s));
const digits = "123456789";
let s = "";
for (let i = 0; i < 12; i++) s += digits;
const v = BigInt(s);
console.log(v, v.toString() === s);
console.log(BigInt("0x" + "f".repeat(40)) === 2n ** 160n - 1n);
