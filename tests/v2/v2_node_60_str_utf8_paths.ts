// UTF-8 decode / encode and two-byte search fast paths (w-v2str): Buffer.toString, StringDecoder across chunk boundaries,
// Buffer.from / byteLength / write, includes / indexOf / split on one- and two-byte strings, ropes and substrings.
// Non-ASCII, surrogate pairs, lone surrogates, invalid UTF-8 cut across chunks, empty strings; random inputs with a fixed seed.
import { StringDecoder } from "node:string_decoder";

let seed = 12345;
const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const sum = (s: string): string => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007; return s.length + ":" + h; };
const bsum = (b: Uint8Array): string => { let h = 0; for (let i = 0; i < b.length; i++) h = (h * 31 + b[i]) % 1000000007; return b.length + ":" + h; };
const show = (s: string): string => JSON.stringify(s);

// explicit cases
const cases: number[][] = [
  [], [0x41], [0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48], [0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0xc3, 0xa9],
  [0xc3, 0xa9, 0x41], [0xe2, 0x82, 0xac], [0xf0, 0x9f, 0x98, 0x80], [0xed, 0xa0, 0x80], [0xc0, 0x80], [0xe0, 0x80, 0x80],
  [0xf4, 0x90, 0x80, 0x80], [0xf0, 0x9f, 0x98], [0xff, 0xfe, 0x41], [0x80, 0x80, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49],
  [0xc2, 0xa0, 0xc3, 0xbf], [0xc4, 0x80],
];
for (const c of cases) {
  const s = Buffer.from(c).toString();
  console.log(c.length, show(s), Buffer.byteLength(s), bsum(Buffer.from(s)), Buffer.from(s).toString("hex"));
}
console.log(show(Buffer.from("").toString()), Buffer.byteLength(""), Buffer.from("").length);
console.log(Buffer.byteLength("a\ud800b"), Buffer.from("a\ud800b").toString("hex"), Buffer.from("\udc00😀\ud83d").toString("hex"));
console.log(Buffer.byteLength("héllo"), Buffer.byteLength("ÿÿÿÿÿÿÿÿÿ"), Buffer.byteLength("€😀"), Buffer.from("x".repeat(100) + "é").length);
const wb = Buffer.alloc(7);
console.log(wb.write("ab€😀"), wb.toString("hex"), Buffer.alloc(3).write("abcdef"), Buffer.alloc(4).write("ééé"));

// StringDecoder: characters cut across chunks, invalid sequences across chunks, end() with bytes held back
const seqs: number[][][] = [
  [[0xe0, 0x80], []], [[0xf0, 0x9f], [0x41]], [[0xf0], [0x9f], [0x98], [0x80, 0x41]], [[0xe2, 0x82], [0xe2, 0x82, 0xac]],
  [[0x41, 0xc3], [0xa9, 0xc3], [0xa9]], [[0x80, 0x80, 0x80, 0x80, 0xc3], [0xa9]], [[0xc0], [0x80]], [[0xf8, 0x80], [0x80]],
  [[0xed, 0xa0], [0x80]], [[0xf4, 0x90], [0x80, 0x80]], [[0x41, 0x80, 0x80, 0x80], [0x80]], [[0xe2], [], [0x82], [0xac]],
  [[0xf0, 0x9f, 0x98], []],
];
for (const q of seqs) {
  const d = new StringDecoder("utf8");
  const outs = q.map((c) => show(d.write(Buffer.from(c))));
  console.log(outs.join(" "), show(d.end()), show(d.write(Buffer.from("ok"))));
}
// random bytes: whole, in a substring range, and through a StringDecoder in random chunks
const gen = (n: number, mode: number): number[] => {
  const out: number[] = [];
  while (out.length < n) {
    const r = rnd(100);
    if (mode === 0 || (mode === 1 && r < 90) || (mode === 2 && r < 40)) { const run = rnd(20); for (let i = 0; i < run; i++) out.push(rnd(2) ? 97 + rnd(26) : rnd(128)); continue; }
    if (mode === 3 && r < 50) { out.push(rnd(256)); continue; }
    const k = rnd(5);
    const cp = k === 0 ? 0x80 + rnd(0x80) : k === 1 ? 0x100 + rnd(0x700) : k === 2 ? 0x800 + rnd(0xf800) : k === 3 ? 0x10000 + rnd(0x100000) : 0xd800 + rnd(0x800);
    let e: number[];
    if (cp < 0x800) e = [0xc0 | (cp >> 6), 0x80 | (cp & 63)];
    else if (cp < 0x10000) e = [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
    else e = [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
    if (rnd(10) === 0) e = e.slice(0, 1 + rnd(e.length));
    for (const x of e) out.push(x);
  }
  return out.slice(0, n);
};
let line = "";
for (let it = 0; it < 300; it++) {
  const b = Buffer.from(gen(rnd(4) === 0 ? rnd(12) : rnd(400), rnd(4)));
  const s = b.toString();
  const a = rnd(b.length + 1), z = a + rnd(b.length - a + 1);
  const part = b.toString("utf8", a, z);
  const d = new StringDecoder("utf8");
  let acc = "";
  for (let i = 0; i < b.length;) { const n = 1 + rnd(9); acc += d.write(b.subarray(i, i + n)); i += n; }
  acc += d.end();
  const re = Buffer.from(s);
  const sub = s.length > 3 ? s.substring(1, s.length - 1) : s;
  line += [sum(s), sum(part), acc === s ? "=" : "!" + sum(acc), Buffer.byteLength(s), bsum(re), Buffer.byteLength(sub), bsum(Buffer.from(sub))].join(" ") + "\n";
  if (it % 50 === 49) { console.log(line); line = ""; }
}

// search and split on one- and two-byte strings, ropes and substrings
const words = ["alpha", "βeta", "\"control_request\"", "x", "😀", "\n", "ab", "€uro", "\ud800", "control", "é"];
const pick = (): string => words[rnd(words.length)];
for (let it = 0; it < 200; it++) {
  let text = "";
  const n = rnd(60);
  for (let i = 0; i < n; i++) text += rnd(3) ? pick() : "-".repeat(rnd(20));
  const hay = rnd(2) ? text : text.slice(rnd(5));
  const needle = rnd(4) ? pick() : pick() + pick();
  const from = rnd(hay.length + 2);
  const parts = hay.split("\n");
  const ps = hay.split(needle);
  console.log(it, hay.includes(needle), hay.indexOf(needle), hay.indexOf(needle, from), hay.includes(needle, from), parts.length, sum(parts.join("|")), ps.length, sum(ps.join("#")));
}
// long lines in a two-byte buffer, like a process's output read in chunks
let buf = "";
let total = 0, ctl = 0, bytes = 0;
let all = "";
for (let i = 0; i < 1200; i++) all += (rnd(5) === 0 ? "{\"type\":\"control_request\",\"x\":\"" : "{\"type\":\"assistant\",\"t\":\"") + "日本".repeat(rnd(3)) + "y".repeat(rnd(300)) + "\"}\n";
for (let at = 0; at < all.length;) {
  const chunk = all.slice(at, at + 1 + rnd(20000)); at += chunk.length;
  buf += chunk;
  const lines = buf.split("\n");
  buf = lines.pop() ?? "";
  for (const l of lines) { total++; if (l.includes("\"control_request\"")) ctl++; bytes += Buffer.byteLength(l.trim()); }
}
console.log(total, ctl, bytes, show(buf));
// split of a fresh concatenation (cut per half): separators at the seam, at the ends, limits, one- and two-byte halves
const halves = ["", "\n", "ab\n", "\ncd", "line one\nline two\npartial", "日本\nx", "x".repeat(40) + "\n" + "y".repeat(30), "\n\n", "tail-only-no-newline-here", "ü\nü"];
let sp = "";
for (const a of halves) for (const b of halves) {
  const r = (x: string, y: string): string => { let t = x; t += y; return t; };
  for (const lim of [undefined, 0, 1, 2, 3]) {
    const parts = r(a, b).split("\n", lim);
    sp += parts.length + ":" + sum(parts.join("|")) + " ";
  }
  sp += r(a, b).split("x").length + " ";
}
console.log(sp);
// TextEncoder.encodeInto: whole characters while they fit (a pair is never cut, a lone surrogate is U+FFFD), units read / bytes written,
// on flat strings and on parts of a longer one
const te = new TextEncoder();
const intoSrc = ["", "ascii only", "é", "日本語", "a😀b", "\ud800x", "x\udc00", "😀😀", "ü".repeat(20), "mixed é 日 😀 \ud83d end", ("line " + "日".repeat(3)).repeat(8)];
let ei = "";
for (const s0 of intoSrc) for (const part of [false, true]) {
  const s = part ? ("prefix-" + s0 + "-suffix-" + "z".repeat(20)).slice(7, 7 + s0.length + 8) : s0;
  for (const cap of [0, 1, 2, 3, 4, 5, 7, 16, 64]) {
    const d = new Uint8Array(cap + 2).fill(0xEE);
    const r = te.encodeInto(s, d.subarray(0, cap));
    ei += r.read + "/" + r.written + ":" + bsum(d) + " ";
  }
}
console.log(ei);
