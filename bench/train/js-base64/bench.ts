// js-base64 + bs58 + hashids + sqids: encode and decode generated strings, byte arrays and number lists. (bench/train/encoders is this
// without js-base64.)
import { Base64 } from "js-base64";
import bs58 from "bs58";
import Hashids from "hashids";
import Sqids from "sqids";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const hid = [new Hashids("salt one"), new Hashids("pepper", 12), new Hashids("x", 0, "abcdefghijkmnpqrstuvwxyz23456789")], sq = [new Sqids(), new Sqids({ minLength: 10 }), new Sqids({ alphabet: "k3G7QAe51FCsPW92uEOyq4Bg6Sp8YzVTmnU0liwDdHXLajZrfxNhobJIRcMvKt", blocklist: new Set(["86Rf07", "xyz"]) })];
function text(): string { let s = ""; const n = 1 + rnd(30); for (let i = 0; i < n; i++) s += word() + (rnd(6) == 0 ? " é中😀𝒳 " : " "); return s; }
let h = 114, bytes = 0, ok = 0;
for (let i = 0; i < 12000; i++) {
  const t = text(), b = Base64.encode(t), u = Base64.encodeURI(t), raw = new Uint8Array(rnd(48)); for (let k = 0; k < raw.length; k++) raw[k] = rnd(256); if (rnd(4) == 0 && raw.length) raw[0] = 0;
  if (Base64.decode(b) === t) ok++; if (Base64.decode(u) === t) ok++; if (Base64.isValid(i % 2 ? b : t)) ok++;
  const f = Base64.fromUint8Array(raw, i % 2 == 0), back = Base64.toUint8Array(f); if (back.length === raw.length) ok++;
  const e58 = bs58.encode(raw), d58 = bs58.decode(e58); if (d58.length === raw.length && (raw.length == 0 || d58[raw.length - 1] === raw[raw.length - 1])) ok++;
  const nums = [rnd(1000000), rnd(1000), rnd(50)].slice(rnd(3)), hh = hid[i % 3].encode(nums), hd = hid[i % 3].decode(hh); if (hd.join() === nums.join()) ok++;
  const hx = hid[0].encodeHex(Base64.btoa(word()).length.toString(16) + "abc" + (i % 4096).toString(16)), ss = sq[i % 3].encode(nums), sd = sq[i % 3].decode(ss); if (sd.join() === nums.join()) ok++;
  bytes += b.length + u.length + f.length + e58.length + hh.length + ss.length;
  if (i % 3 == 0) h = hash(h, b.slice(0, 40) + "|" + u.slice(-12) + "|" + f + "|" + e58 + "|" + hh + "|" + hid[0].decodeHex(hx) + "|" + ss + "|" + Base64.atob(Base64.btoa(word() + i)));
}
let bad = 0; try { bs58.decode("0OIl"); } catch (e) { bad++; } try { hid[0].decode("@@@"); } catch (e) { bad++; }
console.log("bytes", bytes, "ok", ok, "bad", bad, "hash", h);
