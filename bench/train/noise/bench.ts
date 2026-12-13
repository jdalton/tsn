// simplex-noise + alea + open-simplex-noise: seeded pseudo-random generators and 2D / 3D / 4D gradient noise sampled
// on grids with fractal octaves.
import { createNoise2D, createNoise3D, createNoise4D } from "simplex-noise";
import aleaNs from "alea";
import { makeNoise2D, makeNoise3D, makeNoise4D } from "open-simplex-noise";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const alea: any = (aleaNs as any).default ?? aleaNs;
let h = 274, acc = 0;
for (let round = 0; round < 80; round++) {
  const prng = alea("seed" + round, round), n2 = createNoise2D(prng), n3 = createNoise3D(prng), n4 = createNoise4D(prng), o2 = makeNoise2D(1000 + round), o3 = makeNoise3D(round * 7 + 1), o4 = makeNoise4D(round + 99);
  const W = 64, H = 48; let sum = 0, mx = -9, hist = new Array(8).fill(0), c = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0, amp = 1, fq = 1 / 32; for (let o = 0; o < 4; o++) { v += amp * n2(x * fq, y * fq); amp *= 0.5; fq *= 2; } const w = n3(x / 20, y / 20, round / 3) * 0.5 + o2(x / 16, y / 16) * 0.3 + o3(x / 24, y / 24, round) * 0.2, q = (x & 7) == 0 ? n4(x / 9, y / 9, round, 0.5) + o4(x / 30, y / 30, 1, round / 5) : 0, t = v * 0.5 + w + q * 0.1; sum += t; if (t > mx) mx = t; hist[Math.max(0, Math.min(7, Math.floor((t + 2) * 2)))]++; c = (Math.imul(c, 31) + Math.round(t * 1e6)) | 0; }
  const s = sum.toFixed(6) + ":" + mx.toFixed(6) + ":" + hist.join(",") + ":" + c + ":" + prng().toFixed(8) + ":" + prng.uint32() + ":" + prng.fract53().toFixed(12) + ":" + JSON.stringify(prng.exportState()).length;
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
