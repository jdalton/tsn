// opentype.js: build fonts from generated glyph outlines, write them to OpenType binary data, parse the data back,
// and lay out strings (glyph lookup, kerning, advance widths, paths, bounding boxes, SVG path data).
import * as opentypeNs from "opentype.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const opentype: any = (opentypeNs as any).Font ? opentypeNs : (opentypeNs as any).default;
function outline(k: number): any { const p = new opentype.Path(), w = 300 + rnd(300), top = 400 + rnd(300); p.moveTo(40, 0); p.lineTo(40, top); if (k % 3 == 0) p.quadraticCurveTo(w / 2, top + 120, w, top); else if (k % 3 == 1) p.curveTo(w / 3, top + 80, 2 * w / 3, top - 80, w, top); else p.lineTo(w, top); p.lineTo(w, 0); p.close(); if (k % 2) { p.moveTo(100, 100); p.lineTo(w - 60, 100); p.lineTo(w - 60, top - 100); p.lineTo(100, top - 100); p.close(); } return p; }
let h = 292, bytes = 0;
for (let round = 0; round < 40; round++) {
  const glyphs = [new opentype.Glyph({ name: ".notdef", unicode: 0, advanceWidth: 650, path: new opentype.Path() })], chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,!?";
  for (let i = 0; i < chars.length; i++) glyphs.push(new opentype.Glyph({ name: "g" + i, unicode: chars.charCodeAt(i), advanceWidth: 400 + rnd(400), path: chars[i] == " " ? new opentype.Path() : outline(i + round) }));
  const font = new opentype.Font({ familyName: "Train" + round, styleName: ["Regular", "Bold", "Italic"][round % 3], unitsPerEm: 1000, ascender: 800, descender: -200, glyphs }), buf = font.toArrayBuffer(), parsed = opentype.parse(buf); bytes += buf.byteLength;
  let s = buf.byteLength + ":" + parsed.numGlyphs + ":" + parsed.unitsPerEm + ":" + JSON.stringify(parsed.names).length + ":" + parsed.tables.os2.usWeightClass + ":" + parsed.tables.head.unitsPerEm + ":" + parsed.ascender + ":" + Object.keys(parsed.tables).sort().join(",");
  for (let k = 0; k < 30; k++) { const text = Array.from({ length: 3 }, word).join(" ") + " " + chars[rnd(chars.length)] + "!" + rnd(100) + "é", size = 12 + rnd(60), path = parsed.getPath(text, rnd(50), 100, size, { kerning: k % 2 == 0, letterSpacing: k % 5 ? 0 : 0.1 }), bb = path.getBoundingBox(), gl = parsed.stringToGlyphs(text); s += "|" + parsed.getAdvanceWidth(text, size).toFixed(3) + ":" + path.commands.length + ":" + bb.x1.toFixed(2) + "," + bb.y2.toFixed(2) + ":" + gl.length + ":" + gl.filter((g: any) => g.index == 0).length + ":" + parsed.charToGlyphIndex(text[0]) + ":" + path.toPathData(2).length + ":" + hash(0, path.toSVG(1)) + ":" + parsed.getPaths(text.slice(0, 5), 0, 0, size).length + ":" + gl[0].getMetrics().xMax + ":" + parsed.getKerningValue(gl[0], gl[1]); }
  h = hash(h, s);
}
console.log("bytes", bytes, "hash", h);
