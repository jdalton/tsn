// BigInt(number): integers convert exactly; fractions, NaN, and infinity throw RangeError.
console.log(BigInt(0), BigInt(-0), BigInt(1), BigInt(-1), BigInt(255), BigInt(4294967296));
console.log(BigInt(2 ** 53), BigInt(2 ** 53 - 1), BigInt(-(2 ** 53)), BigInt(Number.MAX_SAFE_INTEGER), BigInt(Number.MIN_SAFE_INTEGER));
console.log(BigInt(2 ** 61), BigInt(2 ** 62), BigInt(2 ** 63), BigInt(2 ** 64), BigInt(-(2 ** 63)), BigInt(-(2 ** 64)));
console.log(BigInt(1e21), BigInt(1e22), BigInt(1.5e30), BigInt(-1e100));
console.log(BigInt(Number.MAX_VALUE));
console.log(BigInt(123456789.0), BigInt(Math.trunc(12.9)), BigInt(Math.round(1e15 + 0.3)));
console.log(BigInt(true), BigInt(false), BigInt(5n));
function tryBig(x: number): string {
  try {
    return String(BigInt(x));
  } catch (e) {
    if (e instanceof RangeError) return `${e.name}: ${e.message}`;
    return "?";
  }
}
console.log(tryBig(1.5));
console.log(tryBig(-0.1));
console.log(tryBig(NaN));
console.log(tryBig(Infinity));
console.log(tryBig(-Infinity));
console.log(tryBig(1e-7));
console.log(tryBig(123456789.25));
console.log(tryBig(42));
