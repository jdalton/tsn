// new RegExp(...) in a program with try/catch (the "checked" constructor, rt tsn_re_new_ck) goes through the compiled-code cache like
// the plain one: the same pattern is compiled once (marked builds the same few rules ~900,000 times per run: every one was compiled
// again and its bytecode leaked, 1.1 GB; bugs.md 12-06 w-gcfix). Each object still has its own lastIndex; a bad pattern still throws.
function rule(word: string): RegExp {
  return new RegExp("^(?:" + word + ")\\s+(\\d+)", "g");
}
let hits = 0;
for (let i = 0; i < 200000; i++) {
  const re = rule(i % 3 === 0 ? "alpha" : "beta");
  re.lastIndex = 0;
  const m = re.exec(i % 3 === 0 ? "alpha 12 x" : "beta 7");
  if (m) hits += Number(m[1]) + re.lastIndex;
}
console.log(hits);
const a = rule("alpha"), b = rule("alpha");
a.exec("alpha 1");
console.log(a.lastIndex, b.lastIndex, a.source, a === b);
for (const bad of ["(", "a)", "[z-a]"]) {
  try {
    new RegExp(bad);
    console.log("no error", bad);
  } catch (e) {
    console.log("SyntaxError", e instanceof SyntaxError);
  }
}
try { rule("("); } catch (e) { console.log("rule threw", e instanceof SyntaxError); }
console.log(rule("gamma").test("gamma 3"));
