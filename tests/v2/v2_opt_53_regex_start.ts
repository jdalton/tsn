export {};
// The search for a match: patterns whose first character, or whose only place, is known are not tried at every position.
// Every pattern × flags × subject: exec with lastIndex walking on, replace, split, search, test.
const patterns = [
  "a", "ab|cd", "^a", "^a|^b", "(^a|^b)c?", "^(?:a|b)", "(?:^a)*b", "^", "$", "a$", "^$", "\\b", "\\bfoo\\b", "\\Bo", "o\\B", "[a-c]+", "[^a-c]+", ".", ".+?", "\\d+", "\\s*x", "\\w", "\\W+",
  "(?=b)b", "(?!a)b", "(?<=a)b", "(?<!a)b", "(a)?b", "(a*)*c", "(?:)", "a{0}b", "a{0,2}b", "a{2,}", "x*", "x*$", "\\n", "\\r\\n|\\r", "[\\u00e0-\\u00ff]", "é", "[é€]", "€", "ſ", "k", "K", "\\u212a", "s", "i", "ı", "İ", "ß",
  "😀", "[😀x]", "\\ud83d", "\\ude00", "[\\ud800-\\udbff]", "([ab])\\1", "(?<q>a)b\\k<q>", "[\\s\\S]b", "a|", "|a", "(?:a|)b", "^\\s+|\\s+$", "\\/\\*[^]*?\\*\\/", "[]", "[^]", "a.c", "(?:a(?=b)|c)", "\\0", "[\\x00-\\x1f]", "-", "&(?!amp;)", "[&<>\"']",
];
const flags = ["", "i", "m", "im", "s", "u", "iu", "y", "g", "gi", "gm", "gu", "giu"];
const subjects = [
  "", "a", "b", "abcd", "xxabxab", "aaab\nab\r\nc", "foo foob ofoo", "éàÿ a", "a€b😀x", "😀😀a", "\ud83d a \ude00", "k K K s S ſ i I ı İ ß", "line1\nline2 x y", "  trim  ", "a/* x */b/**/", "&amp;&lt;<\"'", "\u0000\u0001z", "aabbcc112233",
  "x".repeat(70) + "ab" + "y".repeat(70) + "€ab",
];
let h = 0;
let n = 0;
function mix(s: string): void {
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  n++;
}
for (const p of patterns) {
  const h0 = h;
  for (const f of flags) {
    let re: RegExp;
    try {
      re = new RegExp(p, f);
    } catch {
      mix("bad");
      continue;
    }
    for (const s of subjects) {
      for (let k = 0; k < 4; k++) {
        const m = re.exec(s);
        mix(m ? m.index + ":" + m.map(String).join("|") + re.lastIndex : "no" + re.lastIndex);
        if (!re.global && !re.sticky) break;
      }
      re.lastIndex = 1;
      mix(String(re.test(s)) + re.lastIndex);
      re.lastIndex = 2;
      mix(String(re.exec(s)?.index));
      re.lastIndex = 0;
      mix(s.replace(re, "<$&>"));
      mix(String(s.search(re)));
      mix(s.split(re, 12).join("~"));
      if (re.global) mix([...s.matchAll(re)].map((m) => m.index).join());
    }
  }
  console.log(JSON.stringify(p), h === h0 ? "-" : h);
}
console.log(n);
// regular expressions made at run time and dropped (the collector frees what belongs to them)
let c = 0;
for (let i = 0; i < 3000; i++) {
  const re = new RegExp("(?:k" + i + "|z)[^" + (i % 10) + "]$");
  if (re.test("xxk" + i + "q")) c++;
}
console.log(c);
