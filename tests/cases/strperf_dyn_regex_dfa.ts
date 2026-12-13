// Runtime-built regexes (not compile-time literals) go through the lazy-DFA pre-test before the backtracker.
// Results, captures and lastIndex must match Node for anchors, \b, multiline, /i, alternation, g and y flags,
// and for patterns the DFA does not take (backreferences, lookaround).
function mk(src: string, flags: string): RegExp {
  return new RegExp(src, flags);
}
const pats: [string, string][] = [
  ["^/users/([^/]+?)/?$", "i"],
  ["^/api/v(\\d+)/items/(\\d+)(?:/)?$", ""],
  ["\\bcat\\b", "g"],
  ["^foo$", "m"],
  ["a|ab|abc", "g"],
  ["[a-f0-9]{4,}", "gi"],
  ["x*", "g"],
  ["(?:ab)+c", "y"],
  ["colou?r", "i"],
  ["\\s+$", ""],
  ["\\B-\\B", "g"],
  ["(a)\\1", "g"],
  ["foo(?=bar)", "g"],
  ["(?<!x)y", "g"],
  ["[^\\n]*end$", "m"],
  ["\\d{3}-\\d{4}", ""],
  ["é+", "gi"],
];
const subjects = [
  "/users/alice", "/users/Bob/", "/USERS/x/y", "/api/v2/items/42", "/api/v2/items/42/", "/api/vx/items/1",
  "the cat sat; concat cat.", "a\nfoo\nbar\nfoo", "abcabc ab a", "deadBEEF 12 ffff0", "", "ababc abc ababab",
  "Colour COLOR colr", "trailing   ", "a-b - c-d", "aa xaa a", "foobar foobaz", "xy yy", "line end\nnope\nthe end",
  "call 555-1234 now", "ÉÉé ée", "😀/users/émoji", "no match here at all, just a long-ish line of text without things",
];
let out: string[] = [];
for (let round = 0; round < 3; round++) {
  for (const [src, fl] of pats) {
    const re = mk(src, fl);
    for (const s of subjects) {
      re.lastIndex = 0;
      const t = re.test(s);
      const li = re.lastIndex;
      re.lastIndex = 0;
      const m = re.exec(s);
      const all = fl.includes("g") ? s.match(re) : null;
      let ms = "null";
      if (m) { const parts: string[] = []; for (let g = 0; g < m.length; g++) parts.push(m[g] === undefined ? "<u>" : m[g]); ms = parts.join("|"); }
      const alls = all ? all.join("|") : "null";
      if (round === 0) out.push(`${src}/${fl} ${JSON.stringify(s)} t=${t} li=${li} m=${ms} i=${m ? m.index : -1} all=${alls}`);
    }
  }
}
// Many failing tests on one cached pattern (the DFA's adaptive probe window is 64 runs).
const route = mk("^/blog/(\\d{4})/(\\d{2})/([a-z0-9-]+)$", "");
let hits = 0;
for (let i = 0; i < 500; i++) {
  const s = i % 50 === 0 ? `/blog/20${10 + (i % 90)}/0${i % 9 + 1}/post-${i}` : `/shop/item/${i}`;
  if (route.test(s)) hits++;
}
out.push(`hits=${hits}`);
// Sticky scanning with lastIndex.
const tok = mk("\\s*([a-z]+|\\d+|[(){}])", "y");
const src = "foo (12 bar) { baz 7 }";
const toks: string[] = [];
let mm: RegExpExecArray | null;
while ((mm = tok.exec(src)) !== null) toks.push(mm[1] + "@" + tok.lastIndex);
out.push(toks.join(" ") + " end=" + tok.lastIndex);
console.log(out.join("\n"));
