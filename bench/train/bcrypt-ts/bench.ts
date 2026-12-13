// bcrypt-ts: bcrypt hashes at cost 4 with fixed generated salts (no random salt), compareSync, getRounds / getSalt,
// truncation at 72 bytes.
import { hashSync, compareSync, getRounds, getSalt, truncates } from "bcrypt-ts";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const b64 = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function salt(): string { let s = "$2" + ["a", "b", "y"][rnd(3)] + "$0" + (4 + rnd(2)) + "$"; for (let i = 0; i < 21; i++) s += b64[rnd(64)]; return s + ".Oeu"[rnd(4)]; }
let h = 67, ok = 0;
for (let i = 0; i < 60; i++) {
  const pw = word() + rnd(1000) + (rnd(4) == 0 ? "ü€" : "") + (rnd(8) == 0 ? "x".repeat(80) : "");
  const s = salt(); const hs = hashSync(pw, s);
  if (compareSync(pw, hs)) ok++; if (compareSync(pw + "!", hs)) ok += 1000;
  h = hash(h, hs);
  if (i % 6 == 0) console.log(hs, getRounds(hs), getSalt(hs), truncates(pw));
}
console.log("ok", ok, "hash", h);
