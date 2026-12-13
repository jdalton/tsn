// tweetnacl: public-key signatures (sign / verify / open), authenticated encryption (box, secretbox), X25519 key agreement
// and SHA-512, all with keys, nonces and messages from a deterministic generator.
import nacl from "tweetnacl";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function bytes(n: number): Uint8Array { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = rnd(256); return b; }
function sum(b: Uint8Array): number { let s = 0; for (let i = 0; i < b.length; i++) s = (Math.imul(s, 33) + b[i]) | 0; return s; }
let h = 32, ok = 0, bad = 0;
for (let i = 0; i < 12; i++) {
  const kp = nacl.sign.keyPair.fromSeed(bytes(32));
  const msg = bytes(50 + rnd(400));
  const sig = nacl.sign.detached(msg, kp.secretKey);
  if (nacl.sign.detached.verify(msg, sig, kp.publicKey)) ok++;
  msg[3] ^= 1; if (!nacl.sign.detached.verify(msg, sig, kp.publicKey)) bad++;
  const signed = nacl.sign(msg, kp.secretKey); const opened = nacl.sign.open(signed, kp.publicKey); if (opened && opened.length == msg.length) ok++;
  h = (h ^ sum(sig) ^ sum(kp.publicKey)) | 0;
  const alice = nacl.box.keyPair.fromSecretKey(bytes(32)), bob = nacl.box.keyPair.fromSecretKey(bytes(32));
  const nonce = bytes(nacl.box.nonceLength), plain = bytes(200 + rnd(2000));
  const boxed = nacl.box(plain, nonce, bob.publicKey, alice.secretKey);
  const un = nacl.box.open(boxed, nonce, alice.publicKey, bob.secretKey); if (un && sum(un) === sum(plain)) ok++;
  boxed[5] ^= 0x40; if (nacl.box.open(boxed, nonce, alice.publicKey, bob.secretKey) === null) bad++;
  const shared = nacl.box.before(bob.publicKey, alice.secretKey), shared2 = nacl.scalarMult(alice.secretKey, bob.publicKey);
  h = (h ^ sum(shared) ^ sum(shared2) ^ sum(boxed)) | 0;
}
const key = bytes(nacl.secretbox.keyLength);
for (let i = 0; i < 300; i++) {
  const nonce = bytes(nacl.secretbox.nonceLength), plain = bytes(100 + rnd(8000));
  const c = nacl.secretbox(plain, nonce, key);
  const p = nacl.secretbox.open(c, nonce, key); if (p && p.length == plain.length && sum(p) === sum(plain)) ok++;
  h = (h ^ sum(c) ^ sum(nacl.hash(plain))) | 0;
  if (i % 10 == 0) { c[c.length - 1] ^= 1; if (!nacl.secretbox.open(c, nonce, key)) bad++; if (nacl.verify(nacl.hash(plain), nacl.hash(plain))) ok++; }
}
console.log("ok", ok, "bad", bad, "hash", h);
