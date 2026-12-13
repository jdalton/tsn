// bcryptjs alone: 24 hashes with fixed salts and low cost (5-7), compared against right and wrong passwords. Was in _slow at
// Previously ~7.7x Node; optimized to ~1.6x Node.
import bcrypt from "bcryptjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 86, ok = 0, total = 0;
const salts = ["$2b$06$abcdefghijklmnopqrstuu", "$2a$05$CCCCCCCCCCCCCCCCCCCCC.", "$2b$07$......................"];
for (let i = 0; i < 24; i++) {
  const pw = word() + rnd(1000) + (i % 5 == 0 ? " пароль" : ""), hsh = bcrypt.hashSync(pw, salts[i % 3]);
  if (bcrypt.compareSync(pw, hsh)) ok++; if (!bcrypt.compareSync(pw + "x", hsh)) ok++;
  h = hash(h, hsh + bcrypt.getRounds(hsh) + bcrypt.getSalt(hsh) + bcrypt.truncates(pw));
}
console.log("ok", ok, "total", total, "hash", h);
