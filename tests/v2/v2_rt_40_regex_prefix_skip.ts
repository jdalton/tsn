// dynamic patterns (the engine, not a compiled matcher) that start with a straight run of characters and capture saves: the
// engine is entered behind the run once the prefix was found — captures, flags and positions must be as without that
const out: string[] = [];
let seed = 12345;
function rnd(n: number): number { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; }
const dyn = (src: string, fl: string) => new RegExp(src.split("").join(""), fl);
const fixed: [string, string][] = [
  ["^(?:\\/user\\/([^\\/]+)(?:\\/$)?)$", "i"], ["^(?:\\/user\\/([^\\/]+)\\/posts\\/([^\\/]+)(?:\\/$)?)$", "i"], ["^(?:\\/files\\/([^]+)(?:\\/$)?)$", "i"],
  ["^(?:\\/a\\/([^\\/]+)\\/c(?:\\/$)?|\\/a\\/c(?:\\/$)?)$", "i"], ["^(a)(b(c))d", ""], ["(ab)(c)?", ""], ["(a(b(c(d(e(f))))))g", ""], ["((((((ab))))))c", "g"],
  ["^abcdefghijklmnopqrstuvwxyz(\\d)", ""], ["abcdefghijklm(n)?o", "i"], ["^(?<x>ab)(?<y>c)", "d"], ["(a)b\\b(c)?", ""], ["a(?:b)(c)\\1", ""],
  ["k(é)s", "i"], ["K(É)S", "iu"], ["^ſ(s)", "i"], ["^s(ſ)", "iu"], ["ab(c)", "y"], ["^ab(c)", "y"], ["^ab(c)", "m"], ["^ab(c)", "gm"],
  ["(a)(b)(c)(d)(e)f", ""], ["a(|b)c", ""], ["ab(?=c)(c)", ""], ["ab|ac(d)", ""], ["(ab|ac)(d)", ""], ["\\/(x)\\/", "g"], ["[a]b(c)", ""], ["a{2}b(c)", ""],
];
const subj = ["", "/user/42", "/USER/42/", "/user/42/posts/7", "/files/a/b/c.txt", "/a/c", "/A/b/C/", "/a/b/c/d", "abcd", "xabcabc", "abcdefg", "ababc", "ABCDEFGHIJKLMNOPQRSTUVWXYZ7",
  "abcdefghijklmno abcdefghijklmo", "abc", "ab c", "abcc", "kés KÉS", "ſs sſ", "Kés", "ab", "xab\nabc", "abcdef", "ac", "abcabd acd", "/x//x/", "aab aabc",
  "中abc", "😀abcd", "a", "/user/", "/user//"];
function show(re: RegExp, s: string): string {
  const parts: string[] = [];
  for (const li of [0, 1, 3]) {
    re.lastIndex = li;
    const m = re.exec(s);
    parts.push(m ? m.index + ":" + m.map((x) => x === undefined ? "~" : x).join("|") + (m.groups ? JSON.stringify(m.groups) : "") + ((m as any).indices ? JSON.stringify((m as any).indices) : "") + "@" + re.lastIndex : "-@" + re.lastIndex);
    if (!re.global && !re.sticky) break;
  }
  re.lastIndex = 0;
  return parts.join(" ") + " t" + (re.test(s) ? 1 : 0) + " r" + s.replace(re, "[$1,$2]") + " s" + s.split(re).length + " q" + s.search(re);
}
for (const [src, fl] of fixed) { const re = dyn(src, fl); out.push("/" + src + "/" + fl); for (const s of subj) out.push("  " + show(re, s)); }
// random: a literal head (with capture parentheses opened and closed inside it), then a tail that can fail or backtrack
const heads = ["ab", "a(b)", "(a)b", "(ab)", "(a(b))", "((a)(b))c", "abc(d)", "(?:ab)(c)", "(a)(b)(c)(d)(e)", "ab(c|d)", "a(b)?c", "(ab)+", "(ab)c*"];
const tails = ["", "c", "(c)", "c+", "(c+)d", "[^d]*d", "(.*)d", "(?:c|d)e", "$", "(c)?$", "\\b", "(?=c)", "(?!c)."];
const alpha = "abcde";
let h = 0, cases = 0;
for (let i = 0; i < 400; i++) {
  const src = (rnd(3) === 0 ? "^" : "") + heads[rnd(heads.length)] + tails[rnd(tails.length)];
  const fl = ["", "i", "g", "y", "gi", "m", "u", "iu"][rnd(8)];
  let re: RegExp;
  try { re = dyn(src, fl); } catch (e) { continue; }
  for (let k = 0; k < 12; k++) {
    let s = ""; const n = rnd(9);
    for (let q = 0; q < n; q++) s += rnd(7) === 0 ? alpha[rnd(5)].toUpperCase() : alpha[rnd(5)];
    if (rnd(5) === 0) s = "中" + s;
    const r = show(re, s);
    for (let q = 0; q < r.length; q++) h = (h * 31 + r.charCodeAt(q)) | 0;
    cases++;
    if (i < 12 && k < 3) out.push("/" + src + "/" + fl + " " + JSON.stringify(s) + " " + r);
  }
}
out.push("random cases " + cases + " hash " + h);
console.log(out.join("\n"));
