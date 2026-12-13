// UTF-16 position semantics on non-ASCII strings at random positions (docs/REPORT-strrep.md: the position index of rt/tsn_str.h).
// Strings mix ASCII, 2- and 3-byte characters, astral characters (surrogate pairs) and lone surrogates, at lengths around the
// thresholds (12 / 13, 63 / 64 / 65 bytes, 256, a few KB), built in different ways (literal, concatenation, +=, repeat, slice,
// fromCharCode, JSON.parse, join). Every result is folded into a checksum, compared with Node.
let seed = 20261206;
function rnd(n: number): number { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
const atoms = ["a", "b", "Z", " ", "<", "é", "ß", "—", "€", "東", "😀", "𝄞", "\uD800", "\uDC00", "\uDBFF", "xyz", " ", "￿"];
function make(units: number): string {
  let s = "";
  while (s.length < units) s += atoms[rnd(atoms.length)];
  return s;
}
let h = 0;
function mix(x: number): void { h = (h * 31 + (x | 0)) | 0; }
function mixs(s: string): void { mix(s.length); for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i)); }

function probe(s: string, label: string): void {
  const h0 = h;
  const n = s.length;
  for (let k = 0; k < 300; k++) {
    const i = rnd(n + 3) - 1;
    mix(s.charCodeAt(i) || -7);
    const cp = s.codePointAt(i); mix(cp === undefined ? -9 : cp);
    mixs(s.charAt(i));
    const ix = s[i]; mix(ix === undefined ? -11 : ix.charCodeAt(0));
    const at = s.at(i - 2); mix(at === undefined ? -13 : at.charCodeAt(0));
    const j = rnd(n + 3) - 1;
    mixs(s.substring(i, j));
    mixs(s.slice(i, j));
    mixs(s.slice(-i));
    mixs(s.substr(i, rnd(10)));
    const needle = s.substr(rnd(n), 1 + rnd(3));
    mix(s.indexOf(needle, i)); mix(s.lastIndexOf(needle, j)); mix(s.includes(needle, i) ? 1 : 0);
    mix(s.startsWith(needle, i) ? 1 : 0); mix(s.endsWith(needle, j) ? 1 : 0);
  }
  // sequential, reverse and two-ended walks
  for (let i = 0; i < n; i++) mix(s.charCodeAt(i));
  for (let i = n - 1; i >= 0; i--) mix(s.charCodeAt(i));
  for (let i = 0, j = n - 1; i < j; i++, j--) mix(s.charCodeAt(i) ^ s.charCodeAt(j));
  // scanning with substring between hits (entities' pattern)
  let out = "", last = 0;
  for (let i = 0; i < n; i++) {
    const c = s.charCodeAt(i);
    if (c > 0x7f || c === 60) { out += s.substring(last, i) + "[" + c + "]"; last = i + 1; }
  }
  mixs(out + s.substring(last));
  // regex positions on the non-ASCII subject
  const re = /[a-z]+|\uD800|😀/g; let m: RegExpExecArray | null; let cnt = 0;
  while ((m = re.exec(s)) !== null && cnt < 200) { mix(m.index); mix(re.lastIndex); mixs(m[0]); cnt++; }
  // for..of code points
  for (const ch of s) mix(ch.codePointAt(0)!);
  console.log(label, n, h0 !== h ? h : 0);
}

for (const u of [5, 6, 7, 12, 13, 20, 31, 32, 33, 40, 63, 64, 65, 100, 200, 256, 300, 1000, 3000]) {
  const s = make(u);
  probe(s, "plain");
  probe(s + "tail" + s, "concat");
  let t = ""; for (let i = 0; i < 4; i++) t += s.slice(i);
  probe(t, "append");
  probe(s.repeat(3), "repeat");
  probe(s.slice(1, -1), "slice");
  probe(String.fromCharCode(...Array.from(s.slice(0, 400), (c) => c.charCodeAt(0))), "fromcc");
  probe(JSON.parse(JSON.stringify(s)), "json");
  probe(s.split("").join(""), "join");
}
// a long literal (static storage with its own position cache)
const lit = "東京都は日本の首都であり、人口は約千四百万人です。😀 漢字とかなの混じった文。<p>Café &amp; crème — ©2024 “quotes” 😀 a<b & c>d</p>𝄞\uD800x\uDC00y";
probe(lit, "lit");
probe(lit + lit, "lit2");
console.log("done", h);
