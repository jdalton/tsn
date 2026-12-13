// SLOW: 6.2x Node: jsbn-style BigInteger arithmetic over objects used as arrays, in the pure-JS hashes and the ECDSA code; the output is right.
// jsrsasign: pure-JS big-integer RSA / ECDSA signing and verification, hashes (MessageDigest), HMAC, ASN.1 / hex utilities, KJUR.crypto over generated data.
import jsrsasign from "jsrsasign";
const { KJUR, KEYUTIL, RSAKey, BigInteger, hextob64, b64tohex, stohex, hextorstr, ECDSA } = jsrsasign as any;
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 1, acc = 0, ok = 0;
for (let i = 0; i < 2500; i++) {
  const msg = "message " + i + " " + rnd(1e9);
  for (const alg of ["md5", "sha1", "sha256", "sha512", "sha3-256"]) { const md = new KJUR.crypto.MessageDigest({ alg: alg === "sha3-256" ? "sha256" : alg, prov: "cryptojs" }); md.updateString(msg); h = hash(h, md.digest()); }
  const mac = new KJUR.crypto.Mac({ alg: "HmacSHA256", pass: { rstr: "k" + (i % 7) } }); mac.updateString(msg); h = hash(h, mac.doFinal());
  h = hash(h, hextob64(stohex(msg)) + b64tohex("aGVsbG8=") + hextorstr("68656c6c6f"));
}
// ECDSA on secp256r1 with a fixed private key; the signatures use a random k, so only whether they verify is printed
const ec = new KJUR.crypto.ECDSA({ curve: "secp256r1", prv: "1f2e3d4c5b6a79880011223344556677889900aabbccddeeff00112233445566" }); ec.setPublicKeyHex(ec.generatePublicKeyHex());
let enc = 0; for (let i = 0; i < 10; i++) { const dg = new KJUR.crypto.MessageDigest({ alg: "sha256" }); dg.updateString("m" + i); const d = dg.digest(); const sig = ec.signWithMessageHash(d); if (ec.verifyWithMessageHash(d, sig)) enc++; if (!ec.verifyWithMessageHash(d.replace(/^./, "0"), sig)) acc++; }
const bi = new BigInteger("123456789012345678901234567890", 10); let p = bi; for (let i = 0; i < 400; i++) { p = p.multiply(bi).mod(new BigInteger("340282366920938463463374607431768211297", 10)).add(BigInteger.ONE); } h = hash(h, p.toString(16));
console.log("acc", acc, "enc", enc, "hash", h, p.toString(10).length);
