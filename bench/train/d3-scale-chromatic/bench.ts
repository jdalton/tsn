// d3-scale-chromatic: schemes and interpolators (categorical, sequential, diverging, cyclical) sampled over generated positions, with d3-scale colour scales.
import * as sc from "d3-scale-chromatic";
import { scaleSequential, scaleDiverging, scaleQuantize } from "d3-scale";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const interps = Object.keys(sc).filter(k => k.startsWith("interpolate")), schemes = Object.keys(sc).filter(k => k.startsWith("scheme"));
let h = 1, acc = 0;
for (let i = 0; i < 400000; i++) { const f = (sc as any)[interps[i % interps.length]]; const c = f(rnd(1000) / 1000); acc += c.length; if (i % 5 == 0) h = hash(h, c); }
for (const k of schemes) { const s = (sc as any)[k]; if (Array.isArray(s)) { for (const x of s) if (Array.isArray(x)) acc += x.length; else if (typeof x == "string") acc++; h = hash(h, JSON.stringify(s).slice(0, 200)); } }
const seq = scaleSequential(sc.interpolateViridis).domain([0, 100]), div = scaleDiverging(sc.interpolateRdBu).domain([-1, 0, 1]), q = scaleQuantize<string>().domain([0, 1]).range(sc.schemeBlues[7] as any);
for (let i = 0; i < 100000; i++) { h = hash(h, seq(rnd(100)) + div(rnd(200) / 100 - 1) + q(rnd(100) / 100)); }
console.log("acc", acc, "hash", h, interps.length, schemes.length);
