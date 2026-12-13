// new RegExp(...) with compile-time constant arguments is compiled like a literal (src/codegen/refold.rs).
// Output (matches, captures, lastIndex, source, flags) must equal Node's, including the cases that are not folded
// (empty pattern, '/', line terminators) and invalid patterns / flags, which still throw where they are evaluated.
const SEG = "[^\\/#\\?]+?";
const PREFIX = "^/api";
const ID = "(\\d+)";
const NL = "a\nb";
const res: RegExp[] = [
  new RegExp("^/users/" + SEG + "$", "i"),
  new RegExp(PREFIX + "/v" + ID + "/items/" + ID + "(?:/)?$"),
  new RegExp(`\\b(cat|dog)s?\\b`, "g"),
  new RegExp("x*", "g"),
  new RegExp("(?<year>\\d{4})-(?<month>\\d{2})", "y"),
  new RegExp("café", "i"),
  new RegExp(""),
  new RegExp("a/b"),
  new RegExp(NL, "m"),
  new RegExp("\\u{1F600}", "u"),
  new RegExp("[a-z]+", "dg"),
];
const subjects = ["/users/Alice", "/api/v3/items/77/", "cats and dogs, catalog", "xx-x", "2024-05 2025-06", "CAFÉ café", "a/b", "a\nb", "😀!", "Hello World"];
for (const re of res) {
  console.log(`src=${re.source} flags=${re.flags} g=${re.global} y=${re.sticky} li=${re.lastIndex}`);
  for (const s of subjects) {
    re.lastIndex = 0;
    const m = re.exec(s);
    let ms = "null";
    if (m) {
      const parts: string[] = [];
      for (let g = 0; g < m.length; g++) parts.push(m[g] === undefined ? "<u>" : m[g]);
      ms = parts.join("|") + "@" + m.index;
      if (m.groups) ms += " y=" + m.groups.year + " mo=" + m.groups.month;
    }
    console.log(`  ${JSON.stringify(s)} -> ${ms} li=${re.lastIndex}`);
  }
}
// each evaluation is a new object with its own lastIndex
function mk(): RegExp { return new RegExp("o", "g"); }
const a = mk(), b = mk();
a.test("foo");
console.log(a === b, a.lastIndex, b.lastIndex);
// invalid constant patterns and flags still throw SyntaxError at the point of evaluation
const bad = ["(", "a{2,1}", "[z-a]", "*x", "(?<n>a)\\k<m>"];
for (const p of bad) {
  try { new RegExp(p); console.log("no throw", p); } catch (e) { console.log("throws", p, (e as Error).name); }
}
try { new RegExp("a", "gg"); console.log("no throw gg"); } catch (e) { console.log("throws gg", (e as Error).name); }
try { new RegExp("a", "q"); console.log("no throw q"); } catch (e) { console.log("throws q", (e as Error).name); }
