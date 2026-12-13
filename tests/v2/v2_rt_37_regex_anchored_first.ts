// `^` patterns made at run time: the engine checks the first character against the pattern's start set before running
const out: string[] = [];
const subj = ["", "a", "abc", "Abc", "  x", "\n", "!" + "[x]", "[x]", "é", "éa", "😀a", "a😀", "\uDC00", "--", "12. x", "<b>", "\t\n", "aA", "K", "\u212A", "\u017F", "S", "s", "[Z]", "_"];
const pats: [string, string][] = [
  ["^a", ""], ["^a", "i"], ["^a*", ""], ["^$", ""], ["^(?:a|b)", "g"], ["^!?\\[", ""], ["^\\b", ""], ["^\\B", ""],
  ["^(?=b)|^a", ""], ["^(?!a)", ""], ["^.", ""], ["^.", "s"], ["^[^a]", ""], ["^[^a]", "u"], ["^\\p{L}", "u"], ["^.", "u"],
  ["^😀", "u"], ["^\\s*$", ""], ["^(?: {4}|\\t)", ""], ["^\\d{1,9}[.)] ", ""], ["^<[a-z]+>|^</", ""], ["^a", "m"], ["^x", "m"],
  ["^A", "y"], ["^(?:)", ""], ["^[é]", "i"], ["^É", "i"], ["^\\u{1F600}", "u"], ["^(a)|^(é)", "d"], ["^-+$|^-", ""],
  ["^(a)\\1", "i"], ["^[a-z]+$", "i"], ["^k", "iu"], ["^k", "i"], ["^s", "iu"], ["^\\u017F", "i"], ["^[\\[-_]", "i"], ["^[^a-z]", "i"], ["^[w-z]\\b", "iu"], ["^", "gu"], ["^", "u"], ["^", "y"], ["^(?:)", "gu"], ["^\\ud83d", "g"], ["^.", "gu"], ["^😀", "g"],
];
for (const [p, f] of pats) {
  const r = new RegExp(p, f);
  for (const s of subj) {
    r.lastIndex = 0;
    const m = r.exec(s);
    out.push(p + "/" + f + " " + JSON.stringify(s) + " " + JSON.stringify(m) + (m ? " " + m.index : "") + " " + r.lastIndex);
    r.lastIndex = 1;
    out.push(String(r.test(s)) + " " + r.lastIndex);
    r.lastIndex = 1;   // (u: index 1 inside a surrogate pair at 0 starts at 0)
    const m1 = r.exec(s); out.push(m1 ? m1.index + ":" + r.lastIndex : "n:" + r.lastIndex);
    out.push(s.replace(r, "<$&>") + " " + JSON.stringify(s.split(r)) + " " + s.search(r));
  }
}
console.log(out.join("\n"));
