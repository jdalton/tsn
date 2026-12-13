// RegExps made at run time run on libregexp (rt/tsn2_regex.h): a literal prefix is checked before the engine runs at a
// place (case-insensitive too), and greedy loops over one character test (`[^/]+`, `\s*`, `.*`, `[^]+`) run as star_f /
// plus_f — possessive when what follows cannot start with the loop's characters, else giving back only where it can start.
// Random patterns and subjects, compared with Node; and parseInt's short-digit path.
const out: string[] = [];
let seed = 7;
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
const atoms = ["a", "b", "/", "\\.", "[^/]", "[a-c]", "\\s", "\\S", ".", "[^]", "[^a]", "x", "[/.]", "\\w", "\\d", "A", "é",
  "(?=[^/]*/)", "(?![a-c]+x)", "\\b", "(?:[^]+?)", "ab", "/u", "[^\\n]"];
const quants = ["*", "+", "?", "*?", "+?", "{2,}", "", "", ""];
function gen(depth: number): string {
  let o = "";
  const n = 1 + rnd(4);
  for (let i = 0; i < n; i++) {
    const k = rnd(10);
    if (k === 0 && depth < 2) o += "(" + gen(depth + 1) + (rnd(3) === 0 ? "|" + gen(depth + 1) : "") + ")" + (rnd(3) === 0 ? "?" : "");
    else if (k === 1 && depth < 2) o += "(?:" + gen(depth + 1) + "|" + gen(depth + 1) + ")";
    else if (k === 2) o += rnd(2) ? "$" : "^";
    else o += atoms[rnd(atoms.length)] + quants[rnd(quants.length)];
  }
  return o;
}
const alpha = ["a", "b", "/", ".", " ", "\n", "c", "x", "A", "B", "1", "é", "É", "α", "😀", "_", "u"];
let h = 0, cases = 0;
const mix = (s: string) => { for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; };
for (let it = 0; it < 1500; it++) {
  const pat = gen(0);
  const flags = ["", "i", "u", "m", "s", "iu", "im"][rnd(7)];
  let re: RegExp;
  try { re = new RegExp(pat, flags + "g"); } catch (e) { mix("E" + pat); continue; }
  for (let t = 0; t < 6; t++) {
    let s = "";
    const len = rnd(16);
    const wide = rnd(2) === 1;
    for (let i = 0; i < len; i++) s += alpha[rnd(wide ? alpha.length : 12)];
    re.lastIndex = 0;
    let m: RegExpExecArray | null, guard = 0;
    while ((m = re.exec(s)) !== null && guard++ < 40) {
      cases++;
      mix(m.index + ":" + m.join("|"));
      if (m[0] === "") re.lastIndex++;
    }
    mix(s.replace(new RegExp(pat, flags), "<$&>"));
    if (it < 3 && t === 0) out.push(`/${pat}/${flags} ${JSON.stringify(s)} -> ${JSON.stringify(s.replace(re, "[$&]"))}`);
  }
}
out.push(`fuzz ${cases} ${h}`);
// path-to-regexp's shapes: anchored literal prefix, case-insensitive, a loop that cannot give back
const mk = (parts: string[]) => new RegExp("^(?:" + parts.join("") + ")$", "i");
const routes = [mk(["\\/user\\/", "([^\\/]+)", "(?:\\/$)?"]), mk(["\\/files\\/", "([^]+)", "(?:\\/$)?"]), mk(["\\/Shop\\/", "([^\\/]+)", "\\/", "([^\\/.]+)", "(?:\\.([^\\/]+))?"])];
for (const u of ["/user/42", "/USER/42/", "/user/", "/usEr/x/y", "/files/a/b/c.txt", "/files/", "/shop/toys/car.json", "/SHOP/t/c", "/nope", "/user/%E2%82%AC", "/ſhop/a/b", "/user/é"])
  out.push(u + " " + routes.map((r) => JSON.stringify(r.exec(u))).join(" "));
// marked's shapes: lines and indentation
const lines = new RegExp("^( {0,3})([^\\n]+)(?:\\n|$)", "gm"), code = new RegExp("^(?: {4}| {0,3}\\t)[^\\n]+(?:\\n(?:[ \\t]*(?:\\n|$))*)?");
const md = "para one\n    code line\n   three\n\tTab\n\n# head  \nlast";
out.push(JSON.stringify(md.match(lines)), JSON.stringify(code.exec(md.slice(9))), JSON.stringify(("x".repeat(20) + "  y").match(new RegExp("([^ ]+) +y$"))));
// named groups: the groups object's class is kept per pattern after the first match (distinct names), rebuilt otherwise
const named = new RegExp("^(?<value>-?\\d*\\.?\\d+) *(?<type>ms|s|m(?:in)?)?$", "i");
for (const t of ["1.5s", "20", "-3 min", "x", ".5MS"]) { const m = named.exec(t); out.push(JSON.stringify(m && m.groups), m ? Object.keys(m.groups!).join() : "", m ? String(Object.getPrototypeOf(m.groups)) : ""); }
const dupn = new RegExp("(?<y>\\d{4})-(?<m>\\d\\d)|(?<m>\\d\\d)/(?<y>\\d{4})");
for (const t of ["2021-07", "07/2021", "none"]) { const m = dupn.exec(t); out.push(JSON.stringify(m && m.groups)); }
const many = new RegExp(Array.from({ length: 40 }, (_, i) => `(?<g${i}>${String.fromCharCode(97 + (i % 26))})?`).join(""));
for (let r = 0; r < 3; r++) { const m = many.exec("abcdefghij"); out.push(Object.keys(m!.groups!).length + " " + m!.groups!.g3 + " " + m!.groups!.g39); }
// an alternative that starts with a lookahead: the places a match can start come from the lookahead's body (highlight.js modes)
const la = new RegExp("(//)|((?=\\/[^/\\n]*\\/))|((?=\\bfunc\\b))|(\\b(class|enum)(?!\\.)(?=\\b|\\s))|(^#!.*)|((?=x?$))", "gm");
for (const t of ["a // b", "x = /re/g", "  func f()", "enum E", "#!/bin/sh\nfoo", "abc", "abx", "", "q/w\n/z/"]) {
  la.lastIndex = 0; const all: string[] = [];
  for (let m = la.exec(t), k = 0; m && k < 12; m = la.exec(t), k++) { all.push(m.index + ":" + m.findIndex((e, i) => i > 0 && e !== undefined)); if (m[0] === "") la.lastIndex++; }
  out.push(JSON.stringify(t) + " " + all.join(" "));
}
const la2 = /(?=[A-Z])\w+|(?=\d{2})\d/y, la3 = /(?=(?:ab)?)c|(?=$)/;
for (const t of ["Hello", "hello", "12x", "1x"]) { la2.lastIndex = 0; out.push(String(la2.exec(t)), String(la3.exec(t + "c")), String(la3.exec(t))); }
// long alternations (a chain of splits; the head's table by character): keywords, operators, literals, case-insensitive too
const kw = ["break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "export"];
for (const fl of ["g", "gi", "gm"]) {
  const alt = new RegExp("(//.*)|(\\b(?:" + kw.join("|") + ")\\b)|(\\d+(?:\\.\\d+)?)|(\"[^\"]*\")|('[^']*')|(=>|===?|!==?)|([{}()\\[\\]])|([A-Z]\\w*)|(\\s+)|(é+)", fl);
  const src = "const x = 10.5; // note\nclass Foo { do() { return 'a' === \"b\" ? Break : CASE; } }\nexport default Foo => éé debugger";
  const seen: string[] = []; let m: RegExpExecArray | null;
  while ((m = alt.exec(src)) && seen.length < 80) seen.push(m.index + ":" + m.findIndex((e, i) => i > 0 && e !== undefined));
  out.push(fl + " " + seen.join(","));
}
// parseInt: short one-byte digits, and everything else through the general path
const pi = ["0", "7", "42", "ff", "FF", "0x1f", "0X1F", "123456789012", "1234567890123", "12345678901234", "9007199254740993", "08", "-12",
  " 12", "+5", "12abc", "abc", "", "1e3", "١٢", "deadbeefcafe", "fffffffffffff", "1.5", "z", "0"];
for (const s of pi) out.push(`${JSON.stringify(s)} ${parseInt(s)} ${parseInt(s, 16)} ${parseInt(s, 10)} ${parseInt(s, 36)} ${Object.is(parseInt("-0"), -0)}`);
out.push(String(parseInt("abc".slice(1), 16)), String(parseInt(("x" + "123456789abc").slice(1), 16)));
console.log(out.join("\n"));
