// pixelmatch + blurhash + upng-js + omggif: generated RGBA images compared pixel by pixel (anti-aliasing detection, diff
// output), encoded to and decoded from BlurHash strings, PNG (filters, palettes, deflate through pako) and animated GIF.
import pixelmatchNs from "pixelmatch";
import { encode as bhEncode, decode as bhDecode, isBlurhashValid } from "blurhash";
import UPNGNs from "upng-js";
import omggifNs from "omggif";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const pixelmatch: any = (pixelmatchNs as any).default ?? pixelmatchNs, UPNG: any = (UPNGNs as any).default ?? UPNGNs, omggif: any = (omggifNs as any).default ?? omggifNs;
function image(w: number, h: number, k: number): Uint8ClampedArray { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = ((x >> 3) + (y >> 3) + k) & 1; d[i] = c ? 200 - x : (x * 255 / w) | 0; d[i + 1] = (y * 255 / h) | 0; d[i + 2] = ((x * y + k * 31) >> 3) & 255; d[i + 3] = 255; } const cx = 10 + rnd(w - 20), cy = 10 + rnd(h - 20), r = 4 + rnd(10); for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && y >= 0 && x < w && y < h && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) { const i = (y * w + x) * 4; d[i] = 255; d[i + 1] = 40; d[i + 2] = k * 20 & 255; } return d; }
const sum = (u: ArrayLike<number>) => { let s = 0; for (let i = 0; i < u.length; i += 3) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 218, diffs = 0, bytes = 0;
for (let i = 0; i < 26; i++) {
  const W = 96 + (i % 3) * 16, H = 64, a = image(W, H, i), b = image(W, H, i + (i % 4 == 0 ? 0 : 1)), out = new Uint8ClampedArray(W * H * 4);
  const n1 = pixelmatch(a, b, out, W, H, { threshold: 0.1, includeAA: i % 2 == 0, alpha: 0.3, diffColor: [255, 0, 255] }), n2 = pixelmatch(a, b, null, W, H, { threshold: 0.3, diffMask: false }); diffs += n1 + n2;
  const bh = bhEncode(a, W, H, 4, 3), dec = bhDecode(bh, 32, 24, 1 + (i % 3) / 2);
  const png = new Uint8Array(UPNG.encode([a.buffer], W, H, i % 3 == 0 ? 0 : 64)), img = UPNG.decode(png.buffer), rgba = new Uint8Array(UPNG.toRGBA8(img)[0]), anim = new Uint8Array(UPNG.encode([a.buffer, b.buffer, out.buffer], W, H, 32, [100, 200, 50]));
  const gbuf = new Uint8Array(W * H * 3 + 2048), pal: number[] = []; for (let k = 0; k < 64; k++) pal.push(((k * 4) << 16) | ((255 - k * 3) << 8) | (k * 2)); const gw = new omggif.GifWriter(gbuf, W, H, { palette: pal, loop: 0 }); for (let f = 0; f < 3; f++) { const idx = new Uint8Array(W * H), src = f == 0 ? a : f == 1 ? b : out; for (let p = 0; p < idx.length; p++) idx[p] = (src[p * 4] + src[p * 4 + 1]) >> 3 & 63; gw.addFrame(0, 0, W, H, idx, { delay: 5 + f, disposal: 1 }); } const glen = gw.end(), gr = new omggif.GifReader(gbuf.subarray(0, glen)), frame = new Uint8Array(W * H * 4); gr.decodeAndBlitFrameRGBA(1, frame);
  bytes += png.length + anim.length + glen;
  h = hash(h, n1 + ":" + n2 + ":" + sum(out) + ":" + bh + ":" + isBlurhashValid(bh).result + ":" + sum(dec) + ":" + png.length + ":" + sum(png) + ":" + img.width + "x" + img.height + ":" + img.ctype + ":" + sum(rgba) + ":" + anim.length + ":" + UPNG.decode(anim.buffer).frames.length + ":" + glen + ":" + gr.numFrames() + ":" + gr.frameInfo(2).delay + ":" + sum(frame));
}
console.log("diffs", diffs, "bytes", bytes, "hash", h);
