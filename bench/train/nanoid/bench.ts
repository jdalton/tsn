// nanoid: ids from custom alphabets and sizes with a deterministic byte source (customRandom), checked for alphabet
// membership, collisions and character distribution.
import { customRandom, urlAlphabet } from "nanoid";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function bytes(n: number): Uint8Array { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = rnd(256); return b; }
const gens = [customRandom(urlAlphabet, 21, bytes), customRandom("0123456789abcdef", 16, bytes), customRandom("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 10, bytes), customRandom("01", 40, bytes), customRandom("abcdefghijklmnopqrstuvwxyz0123456789_-.~!*", 8, bytes)];
let h = 18, total = 0, dup = 0;
const seen = new Set<string>(); const dist = new Map<string, number>();
for (let i = 0; i < 600000; i++) {
  const g = gens[i % gens.length];
  const id = i % 50 == 0 ? g(5 + (i % 30)) : g();
  total += id.length; h = hash(h, id);
  if (seen.has(id)) dup++; else seen.add(id);
  if (i % 16 == 0) for (const c of id) dist.set(c, (dist.get(c) ?? 0) + 1);
}
let top = ""; let best = 0;
for (const [c, n] of dist) if (n > best || (n == best && c < top)) { best = n; top = c; }
console.log("total", total, "unique", seen.size, "dup", dup, "chars", dist.size, "top", top, best, "hash", h);
