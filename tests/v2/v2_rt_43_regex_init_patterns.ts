// tsn-rxp-pct: 400
// patterns put together when the module starts (new RegExp of a text built by replace / concatenation / join): the
// compiler predicts the texts and gives them matchers the runtime finds by text (src/re_eval.rs). The program builds
// every pattern itself as before: whatever was predicted, nothing may differ from Node (under TSN2_VERIFY every match of
// a matcher is also compared with the engine's).
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
const other = { caret: /(^|[^\[])\^/g, item: (bull: string) => new RegExp(`^( {0,3}${bull})((?:[\t ][^\\n]*)?(?:\\n|$))`) };
function edit(regex: string | RegExp, opt = "") {
  let source = typeof regex === "string" ? regex : regex.source;
  const obj = {
    replace: (name: string | RegExp, val: string | RegExp) => {
      let valSource = typeof val === "string" ? val : val.source;
      valSource = valSource.replace(other.caret, "$1");
      source = source.replace(name, valSource);
      return obj;
    },
    getRegex: () => new RegExp(source, opt),
  };
  return obj;
}
const bullet = /(?:[*+-]|\d{1,9}[.)])/;
const hr = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
const _tag = "address|article|aside" + "|tr|track|ul";
const _comment = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
const lheading = edit(/^(?!bull |hr)((?:.|\n(?!\s*?\n|bull ))+?)\n {0,3}(=+|-+) *(?:\n+|$)/).replace(/bull/g, bullet).replace("hr", hr).getRegex();
const html = edit("^ {0,3}(?:<(tag)[\\s>]|comment[^\\n]*(\\n+|$))", "i").replace("comment", _comment).replace("tag", _tag).getRegex();
const blockNormal = { lheading, html, hr, def: /^ {0,3}\[(x)\]:/ };
const blockGfm = { ...blockNormal, para: edit(/^([^\n]+(?:\n(?!hr|tag| +\n)[^\n]+)*)/).replace("hr", hr).replace("tag", _tag).getRegex(), dollar: edit(/a(X)c/).replace("X", /b$|\$&/).getRegex() };
// join / map / concat / template / flags from a table
const words = ["if", "else", "while", "for"];
const kw = new RegExp("\\b(?:" + words.join("|") + ")\\b", "g");
const kw2 = new RegExp(words.map(w => "(" + w + ")").join("|"));
const either = (...xs: (string | RegExp)[]) => "(?:" + xs.map(x => typeof x === "string" ? x : x.source).join("|") + ")";
const num = new RegExp(either(/0x[0-9a-f]+/, "\\d+\\.\\d+", /\d+/), "iy");
const tbl: { [k: string]: RegExp } = {};
for (const [k, v] of Object.entries({ a: "a+", b: "b{2,}", c: "[c-e]" })) tbl[k] = new RegExp("^" + v + "$", k == "b" ? "i" : "");
// what the build cannot know: the same code on run-time values; a predicted text made with other flags later
const rt = (p: string, f?: string) => new RegExp(p, f);
const dyn = rt(Date.now() < 0 ? "never" : "^(x|y)+z", Date.now() < 0 ? "g" : "");
const again = rt("\\b(?:" + words.join("|") + ")\\b"), again2 = rt(lheading.source, "m"), again3 = rt(lheading.source);
const texts = ["", "Title\n===\n", "a\n---\nb", "- x\n", "<aside>\n", "<!-- c -->\n", "<ASIDE x>", "if (x) else y; for", "0x1F 2.5 77", "abc a$& ab", "line one\nline two\n\n", "***\n", "aaa", "BB", "d", "xyxz", "  - item\n"];
for (const t of texts) {
  const rs: [string, RegExp][] = [["lheading", lheading], ["html", html], ["para", blockGfm.para], ["dollar", blockGfm.dollar], ["kw2", kw2], ["a", tbl.a], ["b", tbl.b], ["c", tbl.c], ["dyn", dyn], ["again", again], ["again2", again2], ["again3", again3], ["item", other.item("-")], ["item2", other.item(bullet.source)]];
  for (const [n, r] of rs) { const m = r.exec(t); out.push(n + " " + (m ? j([...m, m.index]) : "null") + r.test(t)); }
  kw.lastIndex = 0; out.push(j(t.match(kw)), t.replace(kw, "<$&>"), j(t.split(kw2)));
  num.lastIndex = 0; const ns: string[] = []; for (let m; (m = num.exec(t)) && ns.length < 5;) ns.push(m[0] + "@" + num.lastIndex); out.push(ns.join(","));
}
out.push(lheading.source, html.source + "/" + html.flags, blockGfm.para.source, kw.source, kw2.source, num.source + num.flags, tbl.b.source + tbl.b.flags, blockGfm.dollar.source);
let h = 0; for (const s of out) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(out.length, h);
console.log(out.join("\n"));
