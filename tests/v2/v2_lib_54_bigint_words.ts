// BigInt arithmetic on 64-bit words (rt/tsn2_big.h "BigInt values as 64-bit words"): every operator on operands whose
// words are edge patterns (0, 1, 2^64 - 1, 2^63, 2^32 - 1, 2^32, random), both signs, 0 to 40 words, checked against Node
// through a checksum and through printed samples; division identities; the errors; toString in every radix.
let seed = 0x2545f491;
function rnd(): number { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }
const W = 1n << 64n;
function word(): bigint {
  switch (rnd() % 9) {
    case 0: return 0n;
    case 1: return 1n;
    case 2: return W - 1n;
    case 3: return 1n << 63n;
    case 4: return (1n << 63n) - 1n;
    case 5: return (1n << 32n) - 1n;
    case 6: return 1n << 32n;
    case 7: return BigInt(rnd());
    default: return (BigInt(rnd()) << 32n) | BigInt(rnd());
  }
}
function big(words: number, signed = true): bigint {
  let x = 0n;
  for (let i = 0; i < words; i++) x = (x << 64n) | word();
  if (rnd() % 4 === 0) x >>= BigInt(rnd() % 64);   // a top word of any width
  return signed && rnd() % 3 === 0 ? -x : x;
}
const M = (1n << 127n) - 1n;
let h = 7n;
function mix(r: bigint): void { h = (h * 1000003n + (r < 0n ? -r * 2n + 1n : r * 2n)) % M; }
function sizes(i: number): number { const t = rnd() % 16; return t < 6 ? t % 4 : t < 12 ? 1 + (rnd() % 8) : t < 15 ? rnd() % 24 : rnd() % 41; }

let ops = 0, zdiv = 0;
for (let i = 0; i < 6000; i++) {
  const a = big(sizes(i)), b = big(sizes(i));
  mix(a + b); mix(a - b); mix(b - a); mix(a * b); mix(a * a);
  if (b !== 0n) {
    const q = a / b, r = a % b;
    mix(q); mix(r);
    if (q * b + r !== a) console.log("divmod identity fails", i, a, b);
    if ((r < 0n ? -r : r) >= (b < 0n ? -b : b)) console.log("remainder too large", i, a, b);
    if (r !== 0n && (r < 0n) !== (a < 0n)) console.log("remainder sign", i, a, b);
  } else {
    try { mix(a / b); console.log("no throw /"); } catch (e) { if (e instanceof RangeError) zdiv++; else console.log("wrong error", String(e)); }
    try { mix(a % b); console.log("no throw %"); } catch (e) { if (e instanceof RangeError) zdiv++; else console.log("wrong error", String(e)); }
  }
  mix(a & b); mix(a | b); mix(a ^ b); mix(~a); mix(-a);
  const k = BigInt(rnd() % 4 === 0 ? rnd() % 700 : rnd() % 130);
  mix(a << k); mix(a >> k); mix(a >> -k); mix(a << -k);
  mix(BigInt((a < b ? 1 : 0) + (a <= b ? 2 : 0) + (a > b ? 4 : 0) + (a >= b ? 8 : 0) + (a === b ? 16 : 0) + (a == b ? 32 : 0) + (a !== b ? 64 : 0)));
  let c = a; c++; mix(c); c = a; c--; mix(c);
  ops++;
  if (i % 1000 === 999) console.log(i, h.toString(36));
}
console.log("ops", ops, "division by zero", zdiv, h.toString(16));

// the quotient estimate's corrections: dividends made as q * d + r with edge words (the add-back step, a digit of 2^64 - 1)
let dm = 0;
for (let i = 0; i < 20000; i++) {
  const dw = 2 + (rnd() % 6);
  let d = big(dw, false); if (d === 0n) d = W + 1n;
  const q = big(rnd() % 6, false);
  let r = big(dw, false) % d;
  if (rnd() % 5 === 0) r = d - 1n; else if (rnd() % 7 === 0) r = 0n;
  const a = q * d + r;
  const q2 = a / d, r2 = a % d;
  if (q2 !== q || r2 !== r) { console.log("divmod", i, a.toString(16), d.toString(16), q2.toString(16), r2.toString(16)); break; }
  mix(q2); mix(r2);
  // a modulus used again and again, then another (the cached divisor)
  if (i % 3 === 0) { mix((a + 1n) % d); mix((a * a) % d); mix(-a % d); mix(a % -d); mix(-a / d); }
  dm++;
}
console.log("divmod cases", dm, h.toString(16));

// a divisor used many times in a row (its normalized form and reciprocal are kept): dividends up to twice its length and longer
let br = 0;
for (let i = 0; i < 400; i++) {
  const k = 2 + (rnd() % 7);
  let d = big(k, false); if (d < W) d += W + 1n;
  if (i % 10 === 0) d = 1n << BigInt(64 * (k - 1)); else if (i % 10 === 1) d = (1n << BigInt(64 * k)) - 1n; else if (i % 10 === 2) d = (1n << BigInt(64 * (k - 1))) + 1n;
  for (let j = 0; j < 40; j++) {
    let a = big(rnd() % (2 * k + 2), false);
    if (j % 8 === 0) a = d * big(k, false) + (d - 1n); else if (j % 8 === 1) a = d * d - 1n; else if (j % 8 === 2) a = (1n << BigInt(128 * k)) - 1n; else if (j % 8 === 3) a = d * big(k, false);
    const q = a / d, r = a % d;
    if (q * d + r !== a || r >= d || r < 0n) { console.log("repeated divisor", i, j, a.toString(16), d.toString(16), q.toString(16), r.toString(16)); i = 1000; break; }
    mix(q); mix(r); br++;
  }
}
console.log("repeated divisor cases", br, h.toString(16));

// a field loop: mod P of products and sums (the shape of elliptic-curve code), two moduli in turn
const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
function mod(a: bigint, m: bigint): bigint { const r = a % m; return r >= 0n ? r : m + r; }
let x = 3n, y = 5n;
for (let i = 0; i < 20000; i++) {
  x = mod(x * x + y, P); y = mod(y * x - 7n * x, N); x = mod(x - y * y, P);
  if (i % 5000 === 0) console.log(i, x.toString(16), y.toString(16));
}
console.log("field", x.toString(16), y.toString(16));

// boundaries of the word and limb counts
for (const e of [31n, 32n, 33n, 63n, 64n, 65n, 95n, 96n, 127n, 128n, 129n, 255n, 256n, 257n, 2047n, 2048n, 2049n, 4095n, 4096n]) {
  const t = 1n << e, u = t - 1n;
  mix(t + u); mix(t - u); mix(u - t); mix(t * u); mix(u * u); mix((t * u) / u); mix((t * u + 5n) % u); mix(t / u); mix(u / t); mix(u % t); mix(-t % u);
  mix(t & u); mix(t | u); mix(t ^ u); mix(-t & u); mix(-t | u); mix(u >> 1n); mix(u >> e); mix(u << 1n); mix(-u >> 1n); mix(-t >> e); mix(-t >> (e + 1n));
  console.log(String(e), h.toString(36), (t + u).toString(16).length, String(u * u).length);
}
console.log(0n + 0n, 0n * 5n, 5n - 5n, -5n + 5n, 0n / 7n, 0n % 7n, -0n, 0n === -0n, 7n / 7n, -7n / 7n, 7n % 7n, 7n % -7n, 1n << 0n, 0n << 5n, 0n >> 5n, 5n >> 0n);
console.log(typeof (5n - 5n), Object.is(5n - 5n, 0n), [5n - 5n, 0n * 3n].includes(0n), new Map([[0n, "zero"]]).get(9n - 9n));

// the errors
function err(f: () => unknown): string { try { f(); return "no error"; } catch (e) { return (e as Error).name + ": " + (e as Error).message; } }
const one: any = 1n, num: any = 1;
console.log(err(() => 1n / 0n)); console.log(err(() => 1n % 0n)); console.log(err(() => 0n / 0n)); console.log(err(() => (1n << 200n) % 0n));
console.log(err(() => one + num)); console.log(err(() => num * one)); console.log(err(() => one >>> one)); console.log(err(() => +one));
console.log(err(() => 2n ** -1n)); console.log(err(() => BigInt(1.5))); console.log(err(() => BigInt("x")));
console.log(one < num + 1, one == num, one === num, num <= one, one > 0.5, 2n ** 64n > 1.8446744073709552e19, ((1n << 64n) as any) == 18446744073709551616);

// toString in every radix, both signs, several widths
const samples = [0n, 1n, -1n, 35n, 36n, -255n, (1n << 32n) - 1n, 1n << 32n, (1n << 64n) - 1n, 1n << 64n, -(1n << 64n) - 1n, P, -N, big(7), big(13), (1n << 300n) + 12345n];
for (let radix = 2; radix <= 36; radix++) {
  let s = "";
  for (const v of samples) { const t = v.toString(radix); s += t.length + ":" + t.slice(0, 6) + t.slice(-6) + " "; mix(BigInt(t.length)); for (let j = 0; j < t.length; j += 7) mix(BigInt(t.charCodeAt(j))); }
  if (radix === 2 || radix === 7 || radix === 10 || radix === 16 || radix === 32 || radix === 36) console.log(radix, s);
}
console.log(String(P), `${-N}`, BigInt.asUintN(64, -1n), BigInt.asIntN(64, (1n << 63n)), BigInt.asUintN(200, -P), Number(P), Number(-(1n << 64n)), parseInt((1n << 53n).toString()));
console.log("done", h.toString(16));
