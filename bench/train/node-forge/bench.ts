// node-forge: message digests (MD5, SHA-1, SHA-256, SHA-512), HMAC, PBKDF2, AES-CBC / GCM / CTR with explicit keys and IVs,
// DES-EDE3, base64 / hex / UTF-8 utilities, ASN.1 DER encode / decode and big-integer RSA math with fixed primes.
import forgePkg from "node-forge";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const forge: any = forgePkg;
function bytes(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(rnd(256)); return s; }
function msg(): string { let s = ""; const n = 5 + rnd(120); for (let i = 0; i < n; i++) s += word() + (rnd(7) == 0 ? " é中 " : " "); return s; }
let h = 147, ok = 0, total = 0;
for (let i = 0; i < 700; i++) {
  const m = msg(), raw = forge.util.encodeUtf8(m);
  h = hash(h, forge.md.md5.create().update(raw).digest().toHex() + forge.md.sha1.create().update(raw).digest().toHex() + forge.md.sha256.create().update(raw).digest().toHex() + forge.md.sha512.create().update(raw).digest().toHex().slice(0, 32) + forge.md.sha384.create().update(raw).digest().toHex().slice(0, 16));
  const hm = forge.hmac.create(); hm.start("sha256", bytes(20)); hm.update(raw); h = hash(h, hm.digest().toHex());
  const key = bytes([16, 24, 32][i % 3]), iv = bytes(16);
  const c = forge.cipher.createCipher("AES-CBC", key); c.start({ iv }); c.update(forge.util.createBuffer(raw)); c.finish(); const ct = c.output.getBytes();
  const d = forge.cipher.createDecipher("AES-CBC", key); d.start({ iv }); d.update(forge.util.createBuffer(ct)); if (d.finish() && forge.util.decodeUtf8(d.output.getBytes()) === m) ok++;
  const g = forge.cipher.createCipher("AES-GCM", key); g.start({ iv: iv.slice(0, 12), additionalData: "hdr" + i, tagLength: 128 }); g.update(forge.util.createBuffer(raw)); g.finish(); const gct = g.output.getBytes(), tag = g.mode.tag.getBytes();
  const gd = forge.cipher.createDecipher("AES-GCM", key); gd.start({ iv: iv.slice(0, 12), additionalData: "hdr" + i, tagLength: 128, tag: forge.util.createBuffer(i % 9 == 0 ? bytes(16) : tag) }); gd.update(forge.util.createBuffer(gct)); if (gd.finish()) ok++;
  const ctr = forge.cipher.createCipher("AES-CTR", key); ctr.start({ iv }); ctr.update(forge.util.createBuffer(raw)); ctr.finish();
  total += ct.length + gct.length; h = hash(h, forge.util.encode64(ct).slice(0, 60) + forge.util.bytesToHex(tag) + ctr.output.toHex().slice(0, 40));
  if (i % 5 == 0) { const k3 = bytes(24), iv8 = bytes(8), des = forge.cipher.createCipher("3DES-CBC", k3); des.start({ iv: iv8 }); des.update(forge.util.createBuffer(raw)); des.finish(); h = hash(h, des.output.toHex().slice(0, 48)); }
  if (i % 20 == 0) h = hash(h, forge.util.bytesToHex(forge.pkcs5.pbkdf2(m.slice(0, 16), bytes(8), 40, 24, "sha256")));
  const asn = forge.asn1, seq = asn.create(asn.Class.UNIVERSAL, asn.Type.SEQUENCE, true, [asn.create(asn.Class.UNIVERSAL, asn.Type.INTEGER, false, asn.integerToDer(rnd(1e9)).getBytes()), asn.create(asn.Class.UNIVERSAL, asn.Type.OID, false, asn.oidToDer("1.2.840.113549.1.1." + (1 + rnd(11))).getBytes()), asn.create(asn.Class.UNIVERSAL, asn.Type.UTF8, false, raw.slice(0, 40)), asn.create(asn.Class.UNIVERSAL, asn.Type.SET, true, [asn.create(asn.Class.UNIVERSAL, asn.Type.BOOLEAN, false, String.fromCharCode(i % 2 ? 0xff : 0)), asn.create(asn.Class.UNIVERSAL, asn.Type.OCTETSTRING, false, bytes(rnd(200)))])]);
  const der = asn.toDer(seq).getBytes(), back = asn.fromDer(der); if (asn.toDer(back).getBytes() === der) ok++; h = hash(h, forge.util.bytesToHex(der).slice(0, 80) + asn.derToOid(back.value[1].value) + asn.derToInteger(back.value[0].value));
}
const BigInteger = forge.jsbn.BigInteger;
const P = new BigInteger("fffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f", 16), Q = new BigInteger("ffffffff00000001000000000000000000000000ffffffffffffffffffffffff", 16), N = P.multiply(Q), phi = P.subtract(BigInteger.ONE).multiply(Q.subtract(BigInteger.ONE)), e = new BigInteger("65537", 10), dd = e.modInverse(phi);
for (let i = 0; i < 40; i++) { const mm = new BigInteger(forge.util.bytesToHex(bytes(48)), 16), c = mm.modPow(e, N), back = c.modPow(dd, N); if (back.equals(mm)) ok++; h = hash(h, c.toString(16).slice(0, 40) + mm.gcd(N).toString() + c.bitLength()); }
console.log("ok", ok, "total", total, "hash", h, forge.util.decode64(forge.util.encode64("round trip")).length);
