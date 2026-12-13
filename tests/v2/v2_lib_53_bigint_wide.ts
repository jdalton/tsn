// BigInt + - * / % over operands of 1..40 limbs, both signs, zero, equal magnitudes and |a| < |b| (rt/tsn2_big.h: the
// 64-bit word kernels and the stack-buffer fast path of tsn2_big_bin); every result folded into a checksum, some printed.
let s = 0x2545f491;
function rnd(): number { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; }
function big(limbs: number): bigint {
  let r = 0n;
  for (let i = 0; i < limbs; i++) {
    const k = rnd() % 6;
    const w = k === 0 ? 0 : k === 1 ? 0xffffffff : k === 2 ? 0x80000000 : rnd();
    r = (r << 32n) | BigInt(w);
  }
  return rnd() % 3 === 0 ? -r : r;
}
const M = (1n << 61n) - 1n;
let acc = 0n;
function fold(x: bigint): void { acc = (acc * 1000003n + (x % M)) % M; }
for (let it = 0; it < 3000; it++) {
  const a = big(1 + (rnd() % 40));
  let b = big(1 + (rnd() % 40));
  if (rnd() % 5 === 0) b = a >> BigInt(rnd() % 200);
  if (rnd() % 7 === 0) b = -a;
  fold(a + b); fold(a - b); fold(b - a); fold(a * b);
  fold((a < b ? 1n : 0n) + (a <= b ? 2n : 0n) + (a > b ? 4n : 0n) + (a >= b ? 8n : 0n) + (a === b ? 16n : 0n));
  if (b !== 0n) { fold(a / b); fold(a % b); }
  if (a !== 0n) { fold(b / a); fold(b % a); }
  if (it % 500 === 0) console.log(it, String(a * b).slice(0, 40), b !== 0n ? String(a % b).slice(0, 40) : "-");
}
const P = 2n ** 256n - 2n ** 32n - 977n;
let x = 7n;
for (let i = 0; i < 2000; i++) { x = (x * x + 3n) % P; if (x < 0n) x += P; }
console.log("p", x, "acc", acc);
console.log(5n % 7n, -5n % 7n, 5n / 7n, -5n / 7n, 0n - 0n, 3n - 3n, (-3n) + 3n, 10n ** 30n % (10n ** 20n + 7n));
