// String microbenchmark (docs/REPORT-strrep.md): UTF-16 position access on strings of different content.
// Each kernel prints its checksum to stdout (compared with Node) and its time to stderr.
const ascii = "<p class=\"x\">Cafe &amp; creme - (c)2024 \"quotes\" :) a<b & c>d</p>\n".repeat(100);
const mixed = "<p class=\"x\">Café &amp; crème — ©2024 “quotes” 😀 a<b & c>d</p>\n".repeat(100);
const cjk = "東京都は日本の首都であり、人口は約千四百万人です。😀 漢字とかなの混じった文。\n".repeat(150);
const texts: [string, string][] = [["ascii", ascii], ["mixed", mixed], ["cjk", cjk]];

function seqCode(s: string, rounds: number): number {
  let h = 0;
  for (let r = 0; r < rounds; r++) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
function revCode(s: string, rounds: number): number {
  let h = 0;
  for (let r = 0; r < rounds; r++) for (let i = s.length - 1; i >= 0; i--) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
function randCode(s: string, n: number): number {
  let h = 0, x = 12345;
  const len = s.length;
  for (let k = 0; k < n; k++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    h = (h * 31 + s.charCodeAt(x % len)) | 0;
  }
  return h;
}
// entities-like: scan, cut the plain runs with substring, append an escape for special characters
function escapeScan(s: string, rounds: number): number {
  let total = 0;
  for (let r = 0; r < rounds; r++) {
    let out = "", last = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c === 60 || c === 62 || c === 38 || c === 34 || c >= 0x80) {
        if (last !== i) out += s.substring(last, i);
        out += "&#" + c + ";";
        last = i + 1;
      }
    }
    out += s.substring(last);
    total += out.length;
  }
  return total;
}
// split on a separator with indexOf + slice
function splitScan(s: string, rounds: number): number {
  let total = 0;
  for (let r = 0; r < rounds; r++) {
    let p = 0;
    for (;;) {
      const q = s.indexOf(" ", p);
      if (q < 0) { total += s.slice(p).length; break; }
      total += s.slice(p, q).length + q;
      p = q + 1;
    }
  }
  return total;
}
function randSub(s: string, n: number): number {
  let h = 0, x = 777;
  const len = s.length;
  for (let k = 0; k < n; k++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const a = x % len;
    const sub = s.substring(a, a + 8);
    h = (h * 31 + sub.length + sub.charCodeAt(0)) | 0;
  }
  return h;
}
// for..of over code points, and at(-i)
function codePoints(s: string, rounds: number): number {
  let h = 0;
  for (let r = 0; r < rounds; r++) for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) | 0;
  return h;
}

const kernels: [string, (s: string) => number][] = [
  ["seq", (s) => seqCode(s, 300)],
  ["rev", (s) => revCode(s, 300)],
  ["rand", (s) => randCode(s, 2000000)],
  ["escape", (s) => escapeScan(s, 100)],
  ["split", (s) => splitScan(s, 300)],
  ["randsub", (s) => randSub(s, 1000000)],
  ["cp", (s) => codePoints(s, 100)],
];
const T0 = Date.now();
for (const [kn, f] of kernels) {
  for (const [tn, s] of texts) {
    const t0 = Date.now();
    const r = f(s);
    console.log(kn + "/" + tn + " " + r);
    console.error(kn + "/" + tn + " ms " + (Date.now() - t0));
  }
}
console.error("ms", Date.now() - T0);
