// elliptic: ECDSA on secp256k1 and P-256 (deterministic keys from fixed seeds, sign, verify, DER, public-key recovery),
// ECDH shared secrets, and Ed25519 signatures, over generated messages.
// Right on v2 but ~9x slower than Node (docs/REPORT-v2train.md), so not in the training set.
import elliptic from "elliptic";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const EC = elliptic.ec, EdDSA = elliptic.eddsa;
function hex(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += (rnd(256) + 256).toString(16).slice(1); return s; }
const k1 = new EC("secp256k1"), p256 = new EC("p256"), ed = new EdDSA("ed25519");
let h = 85, ok = 0, bad = 0;
for (let i = 0; i < 40; i++) {
  const ec = i % 2 == 0 ? k1 : p256;
  const key = ec.keyFromPrivate(hex(32), "hex"), pub = key.getPublic(i % 3 == 0, "hex"), msg = hex(32);
  const sig = key.sign(msg, { canonical: true }), der = sig.toDER("hex");
  if (ec.keyFromPublic(pub, "hex").verify(msg, der)) ok++;
  if (!key.verify(hex(32), sig)) bad++;
  const rec = ec.recoverPubKey(Buffer.from(msg, "hex"), sig, sig.recoveryParam!, "hex"); if (rec.encode("hex", true) === key.getPublic(true, "hex")) ok++;
  const other = ec.keyFromPrivate(hex(32), "hex"), s1 = key.derive(other.getPublic()).toString(16), s2 = other.derive(key.getPublic()).toString(16); if (s1 === s2) ok++;
  h = hash(h, pub + der + s1 + sig.r.toString(36) + sig.s.bitLength());
  if (i % 4 == 0) { const ek = ed.keyFromSecret(hex(32)), es = ek.sign(msg).toHex(); if (ed.verify(msg, es, ek.getPublic("hex"))) ok++; if (!ed.verify(hex(32), es, ek.getPublic("hex"))) bad++; h = hash(h, es + ek.getPublic("hex")); }
}
console.log("ok", ok, "bad", bad, "hash", h, k1.g.mul(k1.n!.subn(1)).getX().toString(16).slice(0, 16), p256.curve.validate(p256.g));
