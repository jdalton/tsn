// BigInt a % m where the quotient is small (a sum / difference of residues reduced again): every quotient 0..6, divisors of
// 3..9 limbs with a large and a small top limb, negative dividends, zero remainders; checked against a digest of all results.
let seed = 12345;
function rnd32(): bigint { seed = (seed * 1103515245 + 12345) % 2147483648; return BigInt(seed) * 2n + BigInt(seed & 1); }
function big(limbs: number, top: bigint): bigint { let x = top; for (let i = 1; i < limbs; i++) x = (x << 32n) | rnd32(); return x; }
const mods: bigint[] = [];
for (let l = 3; l <= 9; l++) { mods.push(big(l, 0xffffffffn)); mods.push(big(l, 1n)); mods.push(big(l, 0x80000000n)); mods.push(big(l, 3n)); }
mods.push(2n ** 255n - 19n, 2n ** 256n - 2n ** 224n + 2n ** 192n + 2n ** 96n - 1n);
let digest = 0n, count = 0;
for (const m of mods) {
  for (let q = 0n; q <= 6n; q++) {
    for (let k = 0; k < 6; k++) {
      const r = k === 0 ? 0n : k === 1 ? m - 1n : (rnd32() * rnd32()) % m;
      const a = q * m + r;
      for (const x of [a, -a, a + 1n, a - 1n]) {
        const y = x % m;
        digest = (digest * 1000003n + y) % (2n ** 127n - 1n);
        count++;
      }
    }
  }
  let s = 0n; const p = m;
  for (let i = 0; i < 200; i++) { const u = (rnd32() * rnd32()) % p, v = (rnd32() << 40n) % p; s = (s + u) % p; s = (s - v) % p; s = (s + p) % p; }
  digest = (digest * 1000003n + s) % (2n ** 127n - 1n);
}
console.log(count, digest.toString(16));
