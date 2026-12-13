// bn.js: big-integer arithmetic as elliptic-curve and RSA code uses it: modular exponentiation (plain, Montgomery and K-256
// reduction contexts), gcd / modular inverse / square roots, division, base conversion and bit operations.
import BN from "bn.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function big(bits: number): BN { let s = ""; for (let i = 0; i < bits / 4; i++) s += rnd(16).toString(16); return new BN(s.replace(/^0+/, "") || "1", 16); }
let h = 48, acc = 0;
const p = new BN("fffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f", 16);
const red = BN.red(p), mont = BN.mont(p), k256 = BN.red("k256");
for (let i = 0; i < 100; i++) {
  const a = big(256).umod(p), b = big(256).umod(p), e = big(64 + (i % 3) * 64);
  const ar = a.toRed(red), br = b.toRed(red);
  const m1 = ar.redMul(br).redAdd(ar.redSqr()).redSub(br).redPow(e).fromRed();
  const m2 = a.toRed(mont).redMul(b.toRed(mont)).redAdd(a.toRed(mont).redSqr()).redSub(b.toRed(mont)).redPow(e).fromRed();
  const m3 = a.toRed(k256).redInvm().redMul(a.toRed(k256)).fromRed();
  if (m1.eq(m2)) acc++; if (m3.eqn(1)) acc++;
  const inv = a.invm(p), g = a.gcd(b.muln(6)), eg = a.egcd(p);
  if (a.mul(inv).umod(p).eqn(1) && eg.gcd.eqn(1)) acc++;
  const sq = ar.redSqr(); const root = sq.redSqrt(); if (root.redSqr().eq(sq)) acc++;
  h = hash(h, m1.toString(16) + g.toString(10).slice(0, 20) + inv.toString(36).slice(0, 12));
}
for (let i = 0; i < 2500; i++) {
  const a = big(64 + rnd(900)), b = big(32 + rnd(500)).addn(1);
  const q = a.div(b), r = a.mod(b), prod = a.mul(b), sum = a.add(b).sub(b.shln(3)).abs();
  if (q.mul(b).add(r).eq(a)) acc++;
  acc += a.bitLength() + prod.byteLength() + a.zeroBits() + a.cmp(b) + (a.testn(i % 64) ? 1 : 0) + a.modrn(977) + (sum.isEven() ? 1 : 0) + a.and(b).or(b.xor(a).maskn(40)).bitLength() + a.shrn(i % 100).andln(0xff) + a.sqr().iushrn(7).isubn(3).bitLength();
  if (i % 8 == 0) h = hash(h, prod.toString(i % 2 == 0 ? 10 : 16) + r.toString(2).length + a.toArray("le", 200).length + new BN(a.toArrayLike(Uint8Array as any, "be", 150) as any).toString(32).slice(0, 10) + q.toNumber.length + BN.max(a, b).divRound(BN.min(a, b)).toString());
}
console.log("acc", acc, "hash", h);
