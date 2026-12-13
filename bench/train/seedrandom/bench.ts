// seedrandom: the seeded generators (ARC4 default, alea, xor128, xorwow, xorshift7, xor4096, tychei) driving Monte-Carlo
// estimates, shuffles, histograms and state save / restore.
import seedrandom from "seedrandom";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const sr: any = seedrandom;
const makers: [string, (s: string, o?: any) => any][] = [["arc4", (s, o) => sr(s, o)], ["alea", (s, o) => sr.alea(s, o)], ["xor128", (s, o) => sr.xor128(s, o)], ["xorwow", (s, o) => sr.xorwow(s, o)], ["xorshift7", (s, o) => sr.xorshift7(s, o)], ["xor4096", (s, o) => sr.xor4096(s, o)], ["tychei", (s, o) => sr.tychei(s, o)]];
let h = 52;
for (let round = 0; round < 50; round++) {
  for (const [name, make] of makers) {
    const rng = make(word() + round);
    let inside = 0; const hist = new Int32Array(16); let isum = 0;
    for (let i = 0; i < 12000; i++) { const x = rng(), y = rng(); if (x * x + y * y < 1) inside++; hist[(x * 16) | 0]++; if (i % 4 == 0) isum = (isum + rng.int32()) | 0; if (i % 64 == 0) isum = (isum + Math.floor(rng.double() * 1e6)) | 0; }
    const deck: number[] = []; for (let i = 0; i < 208; i++) deck.push(i);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng.quick() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    h = hash(h, name + ":" + inside + ":" + Array.from(hist).join() + ":" + isum + ":" + deck.slice(0, 12).join());
    const a = make("state", { state: true }); for (let i = 0; i < 100; i++) a(); const saved = a.state(); const v1 = a(); const b = make("", { state: saved }); if (b() !== v1) h = hash(h, "restore-mismatch " + name);
  }
}
console.log("hash", h, sr("hello")().toFixed(12), sr.alea("hello").int32());
