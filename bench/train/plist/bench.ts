// plist: build and parse Apple property lists (XML) from generated nested dictionaries / arrays / dates / data / numbers.
import * as plist from "plist";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function val(d: number): any { const r = rnd(d > 2 ? 5 : 8); if (r == 0) return rnd(100000) - 50000; if (r == 1) return rnd(1000) / 8; if (r == 2) return "s<&>\"" + rnd(1000) + "ü"; if (r == 3) return rnd(2) == 0; if (r == 4) return new Date(Date.UTC(2000 + rnd(30), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60))); if (r == 5) return Buffer.from(Array.from({ length: rnd(12) }, () => rnd(256))); if (r == 6) return Array.from({ length: rnd(5) }, () => val(d + 1)); const o: any = {}; for (let i = rnd(6); i > 0; i--) o["Key" + rnd(30)] = val(d + 1); return o; }
let h = 1, acc = 0, same = 0;
for (let i = 0; i < 2500; i++) {
  const o: any = { Root: val(0), Id: i }, xml = plist.build(o); acc += xml.length; h = hash(h, xml);
  const back: any = plist.parse(xml); const xml2 = plist.build(back); if (xml2 === xml) same++; h = hash(h, JSON.stringify(back));
}
console.log("acc", acc, "same", same, "hash", h);
