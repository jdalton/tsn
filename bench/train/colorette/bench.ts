// colorette: createColors with colours forced on and off, nested styles, every colour / background / modifier.
import { createColors } from "colorette";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const on = createColors({ useColor: true }), off = createColors({ useColor: false });
const names = Object.keys(on).filter((k) => k != "isColorSupported").sort();
console.log(names.length, "styles", on.isColorSupported, off.isColorSupported);
let h = 1, len = 0;
for (let i = 0; i < 400000; i++) {
  const c = rnd(3) == 0 ? off : on;
  const a = (c as any)[names[rnd(names.length)]], b = (c as any)[names[rnd(names.length)]];
  const s = a(word() + " " + b(word() + rnd(1000)) + " " + word());
  h = hash(h, s); len += s.length;
  if (i % 50000 == 0) console.log(JSON.stringify(s));
}
console.log("hash", h, "len", len);
