// BigInt `%` and `/` by divisors of special forms against Node: 2^(64 n) - c and its halves and quarters (the folding
// reduction of rt/tsn2_big.h), divisors next to those forms (which must not take it), four-word divisors repeated
// (the cached reciprocal and the Barrett constant), with dividends of every width around multiples of the divisor.
let seed = 0x1badb002;
function rnd(): number { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }
function big(words: number): bigint {
  let r = 0n;
  for (let i = 0; i < words; i++) {
    const t = rnd() % 8;
    const w = t === 0 ? 0n : t === 1 ? 0xffffffffffffffffn : t === 2 ? 1n : t === 3 ? 0xffffffff00000000n : (BigInt(rnd()) << 32n) | BigInt(rnd());
    r = (r << 64n) | w;
  }
  return r;
}
const K = (1n << 89n) - 1n;   // (the checksum's own modulus: two words, not of the folding form after... it is: 2^89 - 1)
let h = 1n, n = 0;
function mix(r: bigint): void { h = (h * 65599n + (r < 0n ? 1n - r - r : r + r)) % K; n++; }
function check(x: bigint, d: bigint): void {
  const q = x / d, r = x % d;
  if (q * d + r !== x) console.log("identity fails", x, d);
  if ((r < 0n ? -r : r) >= (d < 0n ? -d : d)) console.log("remainder too large", x, d);
  if (r !== 0n && (r < 0n) !== (x < 0n)) console.log("remainder sign", x, d);
  mix(q); mix(r);
}
function around(d: bigint): void {
  const words = Math.ceil(d.toString(16).length / 16);
  // multiples of the divisor and their neighbours, the powers of two around its width
  for (const k of [1n, 2n, 3n, 4n, 5n, 7n, 8n, (1n << 64n) - 1n, 1n << 64n, d - 1n, d, d + 1n, big(words), big(2 * words)]) {
    for (const e of [-2n, -1n, 0n, 1n, 2n]) { check(k * d + e, d); check(-(k * d + e), d); check(k * d + e, -d); }
  }
  for (let b = 64 * words - 3; b <= 64 * words + 3; b++) for (const e of [-1n, 0n, 1n]) check((1n << BigInt(b)) + e, d);
  for (let b = 128 * words - 2; b <= 128 * words + 2; b++) for (const e of [-1n, 0n, 1n]) check((1n << BigInt(b)) + e, d);
  // random dividends of every width up to three times the divisor's and beyond the word kernels (32 words)
  for (let w = 0; w <= 3 * words + 2; w++) for (let i = 0; i < 6; i++) check(i & 1 ? -big(w) : big(w), d);
  for (const w of [30, 31, 32, 33, 40]) check(big(w), d);
  // all ones in every width: the largest folds
  for (let w = 1; w <= 2 * words + 1; w++) check((1n << BigInt(64 * w)) - 1n, d);
  // a field loop: products of residues reduced, the divisor repeated (cache, Barrett after three)
  let a = big(words) % d, bb = big(words) % d;
  for (let i = 0; i < 40; i++) { const t = (a * bb) % d; a = (bb + t) % d; bb = (t * t + a) % d; mix(t); }
  mix(a); mix(bb);
}
const forms: bigint[] = [];
for (const nw of [2, 3, 4, 5, 6, 7, 8, 9]) {
  const top = 1n << BigInt(64 * nw);
  for (const c of [1n, 2n, 3n, 4n, 19n, 38n, 977n, (1n << 32n) + 977n, (1n << 63n), (1n << 64n) - 4n, (1n << 64n) - 1n, 1n << 64n, (1n << 64n) + 4n, (1n << 65n) + 8n]) {
    forms.push(top - c);
    if (c % 2n === 0n) forms.push((top - c) / 2n);
    if (c % 4n === 0n) { forms.push((top - c) / 4n); }
    if (c % 8n === 0n) forms.push((top - c) / 8n);
  }
  forms.push(top - 1n - (1n << 64n), top - 1n - (1n << BigInt(64 * nw - 64)), top + 1n, top);
}
// the primes in use: secp256k1 p and n, Curve25519, P-256, P-384, Ed448, P-521, Poly1305, Mersenne 127
forms.push((1n << 256n) - (1n << 32n) - 977n, 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n, (1n << 255n) - 19n,
  (1n << 256n) - (1n << 224n) + (1n << 192n) + (1n << 96n) - 1n, (1n << 384n) - (1n << 128n) - (1n << 96n) + (1n << 32n) - 1n,
  (1n << 448n) - (1n << 224n) - 1n, (1n << 521n) - 1n, (1n << 130n) - 5n, (1n << 127n) - 1n, (1n << 252n) + 27742317777372353535851937790883648493n);
for (const d of forms) { const before = n; around(d); console.log(d.toString(16).length, (d % 1000000007n).toString(), n - before, h.toString(36)); }
// divisors alternating (the cache holds one): the folding form, a plain one, a Barrett one
{
  const ds = [(1n << 256n) - 977n, big(4) | (1n << 255n), (1n << 192n) - 237n, big(3) | 1n, (1n << 255n) - 19n];
  let x = big(8);
  for (let i = 0; i < 400; i++) { const d = ds[(i * 7 + (i >> 3)) % ds.length]; const r = x % d; mix(r); mix(x / d); x = x * 3n + r * r + BigInt(i); if (x > 1n << 520n) x >>= 9n; }
  console.log("alternating", h.toString(36), n);
}
