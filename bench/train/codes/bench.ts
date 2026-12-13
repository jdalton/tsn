// qrcode-generator + jpeg-js: build QR codes for generated strings (type numbers, error-correction levels, modes) and read
// the modules; encode generated RGBA images to JPEG at several qualities and decode them back.
import qrcode from "qrcode-generator";
import jpeg from "jpeg-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 107, dark = 0, bytes = 0, err = 0;
const levels: any[] = ["L", "M", "Q", "H"];
for (let i = 0; i < 100; i++) {
  const qr = qrcode((i % 4 == 0 ? 0 : 10 + rnd(12)) as any, levels[i % 4]);
  if (i % 3 == 0) qr.addData(String(rnd(1e9)) + String(rnd(1e9)), "Numeric"); else if (i % 3 == 1) qr.addData((word() + " " + rnd(999)).toUpperCase(), "Alphanumeric"); else qr.addData("https://example.com/" + word() + "/" + word() + "?q=" + rnd(1e6) + "&é");
  qr.make(); const n = qr.getModuleCount(); let row = 0;
  for (let r = 0; r < n; r++) { row = 0; for (let c = 0; c < n; c++) if (qr.isDark(r, c)) { dark++; row = (row * 2 + 1) | 0; } else row = (row * 2) | 0; h = (Math.imul(h, 31) + row) | 0; }
  if (i % 25 == 0) h = hash(h, String(qr.createSvgTag({ cellSize: 2, margin: 1 }).length) + qr.createASCII(1, 0).length + qr.createDataURL(1, 0).length);
}
for (let i = 0; i < 14; i++) {
  const w = 32 + rnd(64), hh = 32 + rnd(64), data = Buffer.alloc(w * hh * 4);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; data[o] = (x * 255 / w) | 0; data[o + 1] = (y * 255 / hh) | 0; data[o + 2] = ((x ^ y) * (3 + i)) & 255; data[o + 3] = 255; if (rnd(50) == 0) data[o] = rnd(256); }
  const enc = jpeg.encode({ data, width: w, height: hh }, [20, 50, 75, 95][i % 4]); bytes += enc.data.length;
  let x = 0; for (let k = 0; k < enc.data.length; k += 3) x = (Math.imul(x, 31) + enc.data[k]) | 0; h = hash(h, String(x));
  const dec = jpeg.decode(enc.data, { useTArray: true, formatAsRGBA: i % 2 == 0 }); let d = 0; const step = i % 2 == 0 ? 4 : 3; for (let k = 0; k < w * hh; k += 7) d += Math.abs(dec.data[k * step] - data[k * 4]); err += d; h = hash(h, dec.width + "x" + dec.height + ":" + d);
}
console.log("dark", dark, "bytes", bytes, "err", err, "hash", h);
