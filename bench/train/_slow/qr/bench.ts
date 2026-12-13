// qrcode: QR symbols for generated texts — mode segmentation (numeric / alphanumeric / byte / kanji-free mixes),
// Reed-Solomon error correction at four levels, mask selection, and rendering to module matrices, SVG and UTF-8 art.
import QRCodeNs from "qrcode";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const QRCode: any = (QRCodeNs as any).create ? QRCodeNs : (QRCodeNs as any).default;
const levels = ["L", "M", "Q", "H"];
function text(i: number): string { const k = i % 5; if (k == 0) { let s = ""; for (let j = 0; j < 20 + rnd(200); j++) s += rnd(10); return s; } if (k == 1) { let s = ""; const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 $%*+-./:"; for (let j = 0; j < 20 + rnd(150); j++) s += a[rnd(a.length)]; return s; } if (k == 2) return "https://example.com/" + word() + "/" + word() + "?id=" + rnd(1e9) + "&tag=" + word(); if (k == 3) { let s = ""; for (let j = 0; j < 5 + rnd(60); j++) s += word() + (rnd(5) == 0 ? " é中 " : " "); return s; } return "ORDER-" + rnd(1e8) + " " + word() + " " + rnd(1e9) + rnd(1e9) + " mixed/CASE"; }
let h = 227, mods = 0, out = 0; const pending: Promise<void>[] = [];
for (let i = 0; i < 900; i++) {
  const t = text(i), lvl = levels[(i >> 1) % 4], qr = QRCode.create(t, { errorCorrectionLevel: lvl, maskPattern: i % 7 == 0 ? i % 8 : undefined, version: i % 11 == 0 ? 20 : undefined });
  let dark = 0, hm = 0; const d = qr.modules.data; for (let j = 0; j < d.length; j++) { if (d[j]) dark++; hm = (Math.imul(hm, 31) + d[j]) | 0; } mods += d.length;
  h = hash(h, qr.version + ":" + qr.maskPattern + ":" + qr.modules.size + ":" + dark + ":" + hm + ":" + qr.segments.map((s: any) => s.mode.id + s.data.length).join(","));
  if (i % 6 == 0) pending.push(QRCode.toString(t, { type: i % 12 == 0 ? "svg" : "utf8", errorCorrectionLevel: lvl, margin: (i % 3) * 2 }).then((s: string) => { out += s.length; h = hash(h, s.length + ":" + s.slice(s.length >> 1, (s.length >> 1) + 80)); }));
}
await Promise.all(pending);
console.log("modules", mods, "out", out, "hash", h);
