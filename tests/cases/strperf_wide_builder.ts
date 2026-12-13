// A string variable built with += out of ASCII and non-ASCII pieces (the builder slot of codegen/strbuild.rs, appended in place by
// rt/tsn_fast.h tsn_append_wide_in, docs/REPORT-strperf.md §2): earlier values must keep their content, a lone high surrogate at the
// end must join a lone low surrogate appended next, and charCodeAt / substring at random positions of the result (which builds the
// per-unit position table, tsn_s_unit_slow's fast path) must match Node.
let seed = 99;
function rnd(n: number): number { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
const pieces = ["abc", "é", "&amp;", "—", "😀", "\uD83D", "\uDE00", "x", "東京", "<p>", "\uDBFF", "\uDFFF", "ß", "0123456789"];
let h = 0;
function mix(x: number): void { h = (h * 31 + (x | 0)) | 0; }
function build(n: number): string[] {
  let out = "";
  const snaps: string[] = [];
  for (let i = 0; i < n; i++) {
    out += pieces[rnd(pieces.length)];
    if (i % 17 === 0) snaps.push(out);
  }
  snaps.push(out);
  return snaps;
}
for (const n of [3, 40, 200, 900]) {
  const snaps = build(n);
  for (const s of snaps) {
    mix(s.length);
    for (let k = 0; k < 64; k++) {
      const i = rnd(s.length + 2) - 1;
      mix(s.charCodeAt(i) || -1);
      const cp = s.codePointAt(i); mix(cp === undefined ? -3 : cp);
      const j = rnd(s.length + 1);
      const sub = s.substring(i, j);
      mix(sub.length); if (sub.length) mix(sub.charCodeAt(sub.length - 1));
    }
    for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i));
  }
  const last = snaps[snaps.length - 1];
  console.log(n, last.length, snaps[0].length, last.slice(0, 12).length, last.isWellFormed(), h);
}
// the joined pair reads as one code point
let p = "head-é";
p += "\uD83D";
p += "\uDE00tail";
console.log(p.length, p.codePointAt(6), p.indexOf("tail"), [...p].length);
