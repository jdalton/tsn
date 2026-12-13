// jsbarcode (the encoders, without a renderer): encode generated data as CODE128 (auto / A / B / C), CODE39, EAN-13,
// EAN-8, UPC, ITF, ITF-14, MSI (with the check-digit variants), pharmacode and codabar bar patterns.
import barcodesNs from "jsbarcode/bin/barcodes/index.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const B: any = (barcodesNs as any).CODE128 ? barcodesNs : (barcodesNs as any).default.CODE128 ? (barcodesNs as any).default : (barcodesNs as any).default.default;
const digits = (n: number) => Array.from({ length: n }, () => rnd(10)).join(""), opts = { ean128: false, flat: false, displayValue: true, fontSize: 20, height: 100, textMargin: 2 };
let h = 296, bars = 0, invalid = 0;
for (let i = 0; i < 9000; i++) {
  const text = word().toUpperCase() + "-" + rnd(1e6), jobs: [string, string][] = [["CODE128", text + " " + word() + digits(6)], ["CODE128A", text], ["CODE128B", word() + "_" + text], ["CODE128C", digits(12)], ["CODE39", text + " $/+%"], ["EAN13", digits(12)], ["EAN8", digits(7)], ["EAN5", digits(5)], ["EAN2", digits(2)], ["UPC", digits(11)], ["UPCE", digits(6)], ["ITF", digits(10)], ["ITF14", digits(13)], ["MSI", digits(8)], ["MSI10", digits(8)], ["MSI11", digits(8)], ["MSI1010", digits(8)], ["MSI1110", digits(8)], ["pharmacode", String(3 + rnd(130000))], ["codabar", "A" + digits(8) + "-$:/.+B"], ["CODE93", text], ["EAN13", "12ab"], ["CODE128C", digits(5)]];
  let s = ""; for (const [kind, data] of jobs) { const enc = new B[kind](data, { ...opts, mod43: i % 2 == 0, flat: i % 3 == 0 }); if (!enc.valid()) { invalid++; s += kind + "!"; continue; } const e = enc.encode(), parts = Array.isArray(e) ? e : [e], bits = parts.map((p: any) => p.data).join(""); bars += bits.length; s += kind + ":" + bits.length + ":" + hash(0, bits) + ":" + parts.map((p: any) => p.text ?? "").join("/") + ","; }
  h = hash(h, s);
}
console.log("bars", bars, "invalid", invalid, "hash", h);
