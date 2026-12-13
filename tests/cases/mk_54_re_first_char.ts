// A regex without ^: find the starting point by the first possible character first (various writings, flags, wide strings), and the result must match trying every position one by one
const pats: [string, string][] = [
  ["\\r\\n|\\r", "g"], ["[<>\"']|&(?!(#\\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\\w+);)", "g"], ["\\t", ""], ["\\n[ \\t]*\\n[ \\t]*$", ""],
  ["ab+c", "gi"], ["(?<=x)y", "g"], ["\\bfoo\\b", "g"], ["(?:a|b)?c", "g"], ["(a*)b", "g"], ["[\\w-]+@", "g"],
  ["\\\\([!\"#$%&'()*+,\\-./:;<=>?@\\[\\]\\\\^_`{|}~])", "g"], ["k", "gi"], ["s", "gi"], ["é+", "g"], ["[à-ü]", "gu"],
  ["\\u0041\\x42", "gi"], ["(?=b)\\w", "g"], ["x{2,}", "g"], ["[\\d.]+", "g"], ["😀|b", "gu"], ["😀|b", "g"], ["$", "g"], ["a?", "g"],
  ["[^a]", "g"], [".b", "g"], ["\\s+$", ""], ["(?<n>q)\\k<n>", "g"], ["\\0", "g"], ["[\\b]", "g"], ["\\B-", "g"],
  ["\\[[^\\]]*\\]", "g"], ["a.c", "g"], ["(['\"]).*?\\1", "g"], ["<(?! )[^>]+>", "g"], ["x(?=[^y])", "g"], ["`[^`]*?`|<(?! )[^>]*>", "g"], ["\\\\([\\p{P}\\p{S}])", "gu"], ["(?=a)[^b]|q", "g"],
  ["b", "y"], ["^a|^b", "g"], ["(?:x|y)z", "y"], ["^(~~?)(?=[^\\s~])", ""], ["^<[a-z]+>|^&\\w+;", ""], ["^[à-ü]+", "u"], ["^\\s+", ""], ["(.)\\1+", "g"], ["(a)\\1+b|[a-c]", "g"], ["(?<q>['\"])[^'\"]*\\k<q>", "g"], ["[a-c]+|\\d", "g"], ["x|[^x]y", "g"], ["a(?!b|$)", "g"], ["a(?=c|$)", "g"], ["a(?=\\n|$)", "gm"], ["b$|c", "g"], ["b$|c", "gm"], ["\\n(?!\\s*?\\n|[*+-] |#)", "g"], ["(?=[ab])\\w+|q", "g"],
];
const subjects = ["ab\r\nc\rd", "<a href=\"x\">&amp; &foo &#12; 'q'</a>", "a\tb", "x\n \n  ", "ABBC abc aBc", "xy y xyy", "foo food foo",
  "ac bc c cc", "aab b", "me-1@x a_b@", "\\* \\a \\_", "Kelvin K k", "ſ s S", "caféé", "àéü", "AB ab", "abc b", "xxx x",
  "1.2 3", "a😀b😀", "line\n", "aaa", "bab", "zbb", "end   ", "qq q", "a\0b", "a\bb", "a-b -c", "日本Kk😀"];
const out: string[] = [];
for (const [p, f] of pats) {
  const re = new RegExp(p, f);
  for (const s of subjects) {
    if (f.includes("g")) {
      const ms = [...s.matchAll(re)].map(m => m.index + ":" + JSON.stringify(m[0]));
      out.push(p + "/" + f + " " + JSON.stringify(s) + " => " + ms.join(","));
      out.push("  rep " + JSON.stringify(s.replace(re, "[$&]")) + " split " + (p.includes("(") ? -1 : s.split(re).length));
    } else {
      const m = re.exec(s);
      out.push(p + "/" + f + " " + JSON.stringify(s) + " => " + (m ? m.index + ":" + JSON.stringify(m[0]) : "null") + " " + re.test(s));
    }
  }
}
// lastIndex starting from the middle
const g = /b/g; g.lastIndex = 2; const m1 = g.exec("abab"); console.log(m1 ? m1.index : -1, g.lastIndex);
const st = /a|b/y; for (const i of [0, 1, 2, 3, 4]) { st.lastIndex = i; console.log("sticky", i, st.test("xab a"), st.lastIndex); }
const lit = /\r\n|\r/g; console.log("a\r\nb\rc".replace(lit, "|"), "x".replace(lit, "|"));
console.log(/[<>]/.exec("abc<d")?.index, /ab|cd/.exec("xxcdab")?.index);
let h = 0; for (const l of out) for (let i = 0; i < l.length; i++) h = (h * 31 + l.charCodeAt(i)) % 1000000007;
console.log(out.length, h);
for (const l of out.slice(0, 400)) console.log(l);
