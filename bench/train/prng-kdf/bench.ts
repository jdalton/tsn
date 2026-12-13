// mersenne-twister + scrypt-js: MT19937 streams (integers, reals, array seeding) checked against each other, and scrypt key
// derivation (synchronous and asynchronous with progress) over generated passwords and salts.
import MersenneTwisterNs from "mersenne-twister";
import * as scryptNs from "scrypt-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const MersenneTwister: any = (MersenneTwisterNs as any).default ?? MersenneTwisterNs, scrypt: any = (scryptNs as any).default ?? scryptNs;
const enc = (s: string) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }, hex = (u: Uint8Array) => Array.from(u, b => b.toString(16).padStart(2, "0")).join("");
async function main() {
  let h = 199, acc = 0;
  for (let round = 0; round < 30; round++) {
    const a = new MersenneTwister(round * 7919 + 1), b = new MersenneTwister([round, 0x123, 0x234, 0x345]); let x = 0, y = 0;
    for (let i = 0; i < 40000; i++) { x = (x + a.random_int()) | 0; y += b.random() + a.random_incl() + b.random_excl() + a.random_long() + (b.random_int31() & 1); }
    const c = new MersenneTwister(); c.init_seed(round); c.init_by_array([1, 2, 3, round], 4); acc += x & 1023; h = hash(h, x + ":" + y.toFixed(6) + ":" + c.random_int());
  }
  for (let i = 0; i < 5; i++) {
    const pw = enc(word() + " " + word() + i), salt = enc("salt" + word()), k1: Uint8Array = scrypt.syncScrypt(pw, salt, 1 << (8 + i % 2), 8, 1, 32 + i * 8); let ticks = 0;
    const k2: Uint8Array = await scrypt.scrypt(pw, salt, 256, 4, 2, 24, (p: number) => { ticks += p == 1 ? 100 : 1; });
    acc += ticks > 0 ? 1 : 0; h = hash(h, hex(k1) + ":" + hex(k2));
  }
  console.log("acc", acc, "hash", h);
}
main();
