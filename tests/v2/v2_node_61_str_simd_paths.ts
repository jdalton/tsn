// w-v2str2: the wide string scans (rt/tsn2_simd.h) against Node, byte for byte: Buffer.byteLength, Buffer.from, buf.write,
// TextEncoder encode / encodeInto, indexOf / includes / lastIndexOf on one- and two-byte strings, short and long (past the
// vector widths and the 255-block / 8192-block sums), with non-ASCII, surrogate pairs, lone surrogates, invalid UTF-8 and
// empty strings; a substring of each read in place.
let seed = 12345;
const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const pieces = ["a", "plain ascii text ", "\"quoted\" ", "é", "ÿ", "Ω", "日本語", "€", "😀", "\u{10FFFF}", "\uD800", "\uDFFF", "􏰀", "߿", "ࠀ", "￿", "\u0080", "\u007F", "\n"];
const mk = (len: number, mix: number): string => {
  let s = "";
  while (s.length < len) s += rnd(100) < mix ? pieces[3 + rnd(pieces.length - 3)] : pieces[rnd(3)];
  return s;
};
const hash = (b: Uint8Array): number => { let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; return h; };
const lens = [0, 1, 7, 8, 15, 16, 17, 31, 32, 33, 63, 64, 65, 127, 128, 129, 255, 256, 1000, 4097, 70000, 140000];
const out: string[] = [];
const enc = new TextEncoder();
for (const mix of [0, 1, 10, 50]) {
  for (const len of lens) {
    const s = mk(len, mix);
    const parts = [s, s.slice(3, s.length - 2), s.slice(1)];
    for (const p of parts) {
      const b = Buffer.from(p);
      const e = enc.encode(p);
      const dst = new Uint8Array(Math.max(0, b.length - rnd(9)));
      const r = enc.encodeInto(p, dst);
      const w = Buffer.alloc(b.length + 3); const wn = w.write(p, 1);
      out.push([p.length, Buffer.byteLength(p), b.length, hash(b), hash(e), r.read, r.written, hash(dst.subarray(0, r.written)), wn, hash(w)].join(","));
    }
    // searches: a miss, a needle from the end, needles cut / altered, one unit, from offsets
    const needles = ["zz{q", "\"quoted\"", "日本", "😀", "\uD800", "a", "é", s.slice(-5), s.slice(len >> 1, (len >> 1) + 9), s.slice(-12, -1) + "!", ""];
    const r: number[] = [];
    for (const n of needles) {
      r.push(s.indexOf(n), s.indexOf(n, len >> 2), s.lastIndexOf(n), s.includes(n, 3) ? 1 : 0);
      const sub = s.slice(2);
      r.push(sub.indexOf(n), sub.includes(n) ? 1 : 0);
    }
    out.push(r.join(","));
  }
}
// invalid UTF-8 decoded, then encoded again (U+FFFD) and measured
for (const len of [0, 3, 40, 300, 5000]) {
  const raw = new Uint8Array(len);
  for (let i = 0; i < len; i++) raw[i] = rnd(4) === 0 ? 0x80 + rnd(0x80) : rnd(3) === 0 ? 0xE0 + rnd(0x20) : 0x20 + rnd(0x5F);
  const t = Buffer.from(raw).toString("utf8");
  out.push([t.length, Buffer.byteLength(t), hash(Buffer.from(t)), t.indexOf("�"), t.lastIndexOf("�"), t.indexOf("��")].join(","));
}
// empty strings and empty needles
out.push([Buffer.byteLength(""), Buffer.from("").length, "".indexOf(""), "".indexOf("a"), "abc".indexOf("", 9), enc.encodeInto("", new Uint8Array(2)).written].join(","));
let all = 0; for (const l of out) all = Math.imul(all ^ hash(Buffer.from(l)), 16777619) >>> 0;
console.log(out.length, all);
for (let i = 0; i < out.length; i += 37) console.log(out[i]);
