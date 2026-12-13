// String search: indexOf that compares in chunks, and indexOf / slice with positions computed as integers. Compared byte-by-byte against Node.

// 1. Texts and searched-for strings of various lengths, trying every start position (specifically stressing the 16-byte chunk boundary)
let seed = 12345;
function rnd(n: number): number {
  seed = (seed * 48271) % 2147483647;
  return seed % n;
}
let text = "";
for (let i = 0; i < 90; i++) text += "abcab".charAt(rnd(5));
let h = 7;
let hits = 0;
for (let len = 0; len <= 90; len += 3) {
  const hay = text.slice(0, len);
  for (let m = 1; m <= 6; m++) {
    for (let at = 0; at + m <= 20; at += 5) {
      const needle = text.slice(at, at + m);
      for (let from = 0; from <= len + 1; from++) {
        const k = hay.indexOf(needle, from);
        if (k >= 0) hits++;
        h = (h * 31 + k + 2) % 1000000007;
      }
    }
  }
}
console.log("sweep", h, hits);

// 2. Special cases: empty string, longer than the text, exactly at the start and end, overlapping, not found
const s = "the quick brown fox jumps over the lazy dog";
console.log("basic", s.indexOf(""), s.indexOf("", 5), s.indexOf("", 999), s.indexOf(s), s.indexOf(s + "!"), s.indexOf("the"), s.indexOf("the", 1), s.indexOf("dog"), s.indexOf("dog", 40), s.indexOf("dog", 41), s.indexOf("g"), s.indexOf("t", 32), s.indexOf("zz"));
console.log("overlap", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaab".indexOf("aab"), "abababababababababababababababababab".indexOf("babab", 2), "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxy".indexOf("xy"), "0123456789abcdef0123456789abcdefXY".indexOf("XY"), "0123456789abcdefX".indexOf("fX"), "".indexOf("a"), "".indexOf(""));

// 3. The start is not an ordinary integer: negative, non-integer, NaN, infinity, very large
let from = -5;
const f1 = s.indexOf("the", from);
from = from + 5.5;
const f2 = s.indexOf("the", from);
from = from * 100;
const f3 = s.indexOf("the", from);
let nan = 0;
nan = nan / nan;
console.log("from", f1, f2, f3, s.indexOf("the", nan), s.indexOf("the", Infinity), s.indexOf("the", -Infinity), s.indexOf("the", 31), s.indexOf("the", 31.9), s.indexOf("the", 32));

// 4. The result is an integer: used in further computation, as an index, in comparisons; array indexOf / findIndex
const words: string[] = s.split(" ");
const wi = words.indexOf("fox");
const wn = words.indexOf("cat");
const fi = words.findIndex((w: string) => w.length === 5);
const k1 = s.indexOf("quick");
const k2 = s.indexOf("nothing");
let pos = 0;
let count = 0;
let spans = "";
while (true) {
  const k = s.indexOf("o", pos);
  if (k < 0) break;
  count++;
  spans += k - pos + ",";
  pos = k + 1;
}
console.log("ints", wi, wn, fi, words[wi], words[fi + 1], k1 + k2, k1 * 2, k2 === -1, k1 % 3, count, spans, pos, s.charCodeAt(k1), s.charCodeAt(k2), s.lastIndexOf("the"), s.lastIndexOf("zz") + 1);

// 5. slice positions: integer, negative, out of range, reversed, non-integer
const a = 4;
const b = 9;
let c = 2.5;
c = c * 2;
console.log("slice", s.slice(a, b), s.slice(b, a) + "|", s.slice(-3), s.slice(-3, -1), s.slice(a), s.slice(0, 0) + "|", s.slice(40, 100), s.slice(-100, 3), s.slice(c, c + 5), s.slice(a + 0.5, b + 0.5), s.slice(k1, k1 + 5), s.slice(k2, 3), s.slice(s.indexOf("lazy"), s.indexOf("dog") - 1));

// 6. Repeated search in a long text (same code as the benchmark)
const base = "one two three four five six seven eight nine ten ";
const long = base.repeat(300);
const needles: string[] = ["one", "t", "ee f", "seven eight nine ten one", "ten ", "x", "nine tenone"];
let total = 0;
let sum = 0;
for (let n = 0; n < needles.length; n++) {
  const nd = needles[n];
  let p = 0;
  while (true) {
    const k = long.indexOf(nd, p);
    if (k < 0) break;
    total++;
    const frag = long.slice(k, k + 7);
    sum = (sum + k * 3 + frag.charCodeAt(frag.length - 1) + frag.length) % 1000000007;
    p = k + nd.length;
  }
}
console.log("repeat", total, sum, long.includes("ten one"), long.includes("ten  one"), long.startsWith("one two"), long.indexOf("ten ", long.length - 4), long.indexOf("ten ", long.length - 3));
