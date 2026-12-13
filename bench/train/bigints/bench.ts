// big-integer + jsbi + long: arbitrary-precision and 64-bit integer arithmetic over generated operands: factorials, modular
// powers, gcd / lcm, primality, base conversion, bit operations, division with remainders, signed / unsigned 64-bit math.
import bigInt from "big-integer";
import JSBI from "jsbi";
import Long from "long";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function digits(n: number): string { let s = String(1 + rnd(9)); for (let i = 1; i < n; i++) s += rnd(10); return s; }
let h = 115, primes = 0, acc = 0;
for (let i = 0; i < 5000; i++) {
  const a = bigInt(digits(10 + rnd(60))), b = bigInt(digits(5 + rnd(30))), m = bigInt(digits(12)).or(1);
  const q = a.divmod(b), g = bigInt.gcd(a, b), l = bigInt.lcm(b, m);
  if (q.quotient.times(b).plus(q.remainder).equals(a)) acc++;
  h = hash(h, a.times(b).toString(36) + q.remainder.toString() + a.modPow(b, m).toString() + g.toString() + l.bitLength().toString() + a.shiftRight(17).and(b).xor(m).toString(16) + a.square().minus(b.pow(3)).abs().toString().length + a.compare(b) + (b.isEven() ? "e" : "o"));
  if (bigInt(rnd(100000) * 2 + 1).isPrime()) primes++; if (i % 200 == 0 && m.isProbablePrime(5, () => 0.5)) primes++;
  const ja = JSBI.BigInt(a.toString()), jb = JSBI.BigInt(b.toString()), jm = JSBI.BigInt(m.toString());
  const jq = JSBI.divide(ja, jb), jr = JSBI.remainder(ja, jb);
  if (JSBI.equal(JSBI.add(JSBI.multiply(jq, jb), jr), ja)) acc++; if (jr.toString() === q.remainder.toString()) acc++;
  h = hash(h, JSBI.multiply(ja, jb).toString(16) + JSBI.exponentiate(jb, JSBI.BigInt(3)).toString().length + JSBI.signedRightShift(ja, JSBI.BigInt(13)).toString() + JSBI.bitwiseXor(JSBI.bitwiseAnd(ja, jb), jm).toString(2).length + JSBI.asUintN(64, ja).toString() + JSBI.asIntN(32, JSBI.unaryMinus(jb)).toString() + (JSBI.lessThan(ja, jb) ? "<" : ">=") + JSBI.toNumber(jm) % 1000);
  const x = Long.fromString(digits(1 + rnd(18)), false).mul(rnd(2) ? 1 : -1), y = Long.fromBits(rnd(65536) << 16 | rnd(65536), rnd(65536) << 8 | rnd(256), i % 2 == 0), z = Long.fromNumber(rnd(1000000) + 1);
  h = hash(h, x.add(y).toString() + x.mul(z).toString(16) + x.div(z).toString() + x.mod(z).toString() + y.shru(rnd(63)).toString() + x.xor(y).and(z.not()).toString() + x.shl(rnd(40)).toString() + (x.gt(y) ? "g" : "l") + y.toUnsigned().toString() + x.neg().toSigned().getHighBits() + y.toBytesLE().slice(0, 3).join(".") + x.rotl(i % 64).toString(36) + z.countTrailingZeros());
}
let f = bigInt.one; for (let i = 2; i <= 400; i++) f = f.times(i); let jf = JSBI.BigInt(1); for (let i = 2; i <= 400; i++) jf = JSBI.multiply(jf, JSBI.BigInt(i));
console.log("primes", primes, "acc", acc, "hash", h, f.toString().length, jf.toString() === f.toString(), bigInt("zz", 36).toString(), bigInt.fromArray([1, 2, 3], 10).toString(), Long.MAX_VALUE.add(1).toString());
