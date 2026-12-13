// A pseudo-random subject string (ASCII, two/three-byte characters, surrogate pairs, a lone half of a surrogate) x a set of regexes x various flags x a random lastIndex:
// exec's index / lastIndex / groups, replace, and split compared one by one against Node (the rt/tsn_regex.h engine reads UTF-8 directly).
let seed = 12345;
function rnd(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % n;
}
const alpha = ["a", "b", "x", " ", "<", "é", "€", "😀", "𝒳", "\uD83D", "\uDE00", "Ω", "ß", "1"];
function mk(n: number): string {
  let s = "";
  for (let i = 0; i < n; i++) s += alpha[rnd(alpha.length)];
  return s;
}
const pats = [".", "[^a]", "\\uD83D", "\\uDE00", "😀", "(?:)", "a|é", "[<😀€]", "(.)(.?)", "\\b", "(?<=é).", "(?<!a)b", "[\\uD800-\\uDBFF]", "[\\uDC00-\\uDFFF]",
  "\\W+", "\\S{2}", "x*", "(?=😀)", "^.", ".$", "[^]", "(a|😀)\\1", "Ω|ω", "ẞ"];
const flagsets = ["g", "gu", "y", "yu", "gi", "giu", ""];
let total = 0;
let lines: string[] = [];
for (let t = 0; t < 40; t++) {
  const s = mk(rnd(12) + (t % 5 === 0 ? 100 : 1));
  for (const p of pats) {
    for (const f of flagsets) {
      const re = new RegExp(p, f);
      const parts: string[] = [];
      for (let k = 0; k < 4; k++) {
        const li = rnd(s.length + 2);
        re.lastIndex = li;
        const m = re.exec(s);
        if (m === null) parts.push("-" + re.lastIndex);
        else {
          let g = "";
          for (let j = 0; j < m.length; j++) { const v = m[j]; g += v === undefined ? "u" : v.length + ":" + (v.length > 0 ? v.charCodeAt(0) : 0); }
          parts.push(m.index + "," + re.lastIndex + "," + g);
        }
      }
      if (f.indexOf("y") < 0) {
        const r = s.replace(re, (x: string) => "[" + x.length + "]");
        parts.push(String(r.length) + "/" + r.charCodeAt(r.length - 1));
        const sp = s.split(re);
        parts.push(sp.length + "/" + sp.map(z => z === undefined ? -1 : z.length).join("."));
      }
      total += parts.length;
      lines.push(t + " " + p + " " + f + " " + parts.join(" "));
    }
  }
}
console.log(total);
// The output is very long: print it in segments so it is easy to see where it diverges.
for (let i = 0; i < lines.length; i++) console.log(lines[i]);
