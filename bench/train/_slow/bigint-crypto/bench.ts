// jsbn + sjcl: arbitrary-precision integers (modular exponentiation, inverses, gcd, primality tests, RSA arithmetic on
// generated key material) and the Stanford crypto library (SHA-256, HMAC, PBKDF2, AES in CCM / GCM modes, codecs).
import jsbnNs from "jsbn";
import sjclNs from "sjcl";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const BigInteger: any = (jsbnNs as any).BigInteger ?? (jsbnNs as any).default?.BigInteger, sjcl: any = (sjclNs as any).hash ? sjclNs : (sjclNs as any).default;
const hexs = (n: number) => { let s = (1 + rnd(15)).toString(16); for (let i = 1; i < n; i++) s += rnd(16).toString(16); return s; };
const primes = ["fffffffffffffffffffffffffffffffeffffffffffffffff", "ffffffff00000001000000000000000000000000ffffffffffffffffffffffff", "7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed", "c7f1bc1dfb1be82d244aef01228c1409c198894eca9e21430f1669b4aa3864c9f37f3d51b2b4ba1ab9e80f59d267fda1521e88b05117993175e004543c6e3611"].map(p => new BigInteger(p, 16));
let h = 248, acc = 0;
for (let i = 0; i < 800; i++) {
  const p = primes[i % 4], a = new BigInteger(hexs(40 + rnd(60)), 16), b = new BigInteger(hexs(30 + rnd(40)), 16), e = new BigInteger(hexs(8 + rnd(24)), 16);
  let s = a.multiply(b).toString(16) + "|" + a.multiply(b).divide(b).equals(a) + "|" + a.mod(b).toString(36) + "|" + a.modPow(e, p).toString(16) + "|" + a.modInverse(p).multiply(a).mod(p).toString() + "|" + a.gcd(b).toString() + "|" + a.shiftLeft(77).xor(b).shiftRight(13).bitLength() + "|" + a.square().subtract(b.pow(2)).signum() + "|" + b.add(BigInteger.ONE).isProbablePrime(4) + "|" + a.compareTo(b) + "|" + a.toString(10).length + "|" + a.negate().abs().equals(a) + "|" + a.and(b).or(e).bitCount() + "|" + a.divideAndRemainder(e)[1].toString(16) + "|" + a.testBit(i % 100) + "|" + a.toByteArray().length;
  if (i % 4 == 0) { const msg = word() + " " + word() + i, key = sjcl.codec.hex.toBits(hexs(32)), iv = sjcl.codec.hex.toBits(hexs(24)), pt = sjcl.codec.utf8String.toBits(msg.repeat(8)), ad = sjcl.codec.utf8String.toBits("ad" + i), aes = new sjcl.cipher.aes(key);
    const g = sjcl.mode.gcm.encrypt(aes, pt, iv, ad, 96), c = sjcl.mode.ccm.encrypt(aes, pt, iv, ad, 64), hm = new sjcl.misc.hmac(key, sjcl.hash.sha256).encrypt(msg), kd = sjcl.misc.pbkdf2(msg, sjcl.codec.hex.toBits("0a0b0c0d"), 60 + i % 40, 256), s5 = sjcl.hash.sha256.hash(msg), inc = new sjcl.hash.sha256(); inc.update(msg.slice(0, 3)); inc.update(msg.slice(3));
    s += "#" + sjcl.codec.hex.fromBits(g) + "|" + sjcl.codec.base64.fromBits(c) + "|" + sjcl.codec.utf8String.fromBits(sjcl.mode.gcm.decrypt(aes, g, iv, ad, 96)).length + "|" + sjcl.codec.utf8String.fromBits(sjcl.mode.ccm.decrypt(aes, c, iv, ad, 64)).slice(0, 9) + "|" + sjcl.codec.hex.fromBits(hm) + "|" + sjcl.codec.base64url.fromBits(kd) + "|" + sjcl.bitArray.equal(s5, inc.finalize()) + "|" + sjcl.bitArray.bitLength(sjcl.bitArray.clamp(g, 100)) + "|" + sjcl.codec.hex.fromBits(aes.decrypt(aes.encrypt(key.slice(0, 4)))); try { sjcl.mode.gcm.decrypt(aes, g, iv, sjcl.codec.utf8String.toBits("no"), 96); } catch (er) { s += "|" + (er as Error).message.slice(0, 30); } }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
