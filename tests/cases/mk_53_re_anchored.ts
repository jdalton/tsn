// A regex starting with ^ is tried only once at index 0 (a runtime fast path): lastIndex with g, a top-level |, the m flag, escaped \^ \|, | inside [...], new RegExp caching
const cases: [RegExp, string][] = [
  [/^ab/, "xxab"], [/^ab/, "abxx"], [/^a|b/, "xxb"], [/^(a|b)c/, "bcx"], [/^[|x]y/, "|y"], [/^a\|b/, "a|b"],
  [/^b/m, "a\nb"], [/^a|^b/, "xb"], [/^a|^b/, "bx"], [/^a|(^b)|^c/, "cx"], [/^a|b|^c/, "xb"], [/^a|^(b|c)/, "xc"], [/^a|^b/g, "ab"], [/\^a/, "x^a"], [/^$/, ""], [/^a+/g, "aaab"],
];
for (const [re, s] of cases) {
  const m = re.exec(s);
  console.log(String(re), JSON.stringify(s), m ? m[0] + "@" + m.index : "null", re.test(s), s.replace(re, "<$&>"));
}
const g = /^a/g;
g.lastIndex = 1;
const gm = g.exec("aa");
console.log(gm ? gm[0] : "null", g.lastIndex);
const y = /^a/y;
y.lastIndex = 1;
const ym = y.exec("aa");
console.log(ym ? ym[0] : "null", y.lastIndex);
for (let i = 0; i < 3; i++) {
  const r = new RegExp("^" + "x".repeat(i + 1), i === 2 ? "g" : "");
  console.log(r.source, r.flags, r.test("xxx"), r.test("axxx"));
}
console.log(JSON.stringify("xax".split(/^x/)), ("a1b2".match(/^\w\d/g) ?? []).join("|"));
