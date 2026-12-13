// RegExp.prototype.test at sites whose RegExp is predicted (v2_rt_41 changes RegExp.prototype.test at its end: its sites are general)
const out: string[] = [];
const DIGIT = /\d/, FIRST = /b/, ANCH = /^(?:a|é)b?$/i, UNI = /^.$/u, G = /a/g, Y = /a/y, FRZ = /7/;
function tests(s: any): string { return [DIGIT.test(s), FIRST.test(s), ANCH.test(s), UNI.test(s), /z$/.test(s), /^$/.test(s), FRZ.test(s), G.test(s), Y.test(s)].map(x => x ? "1" : "0").join("") + G.lastIndex + Y.lastIndex; }
function pick(re: RegExp, s: string): boolean { return re.test(s); }
const subj: any[] = ["", "a", "7", "x7", "ab", "AB", "é", "😀", "Ж b", "a".repeat(40) + "9z", 12, 7.5, null, undefined, { toString() { return "b7"; } }, ["a", 7], true];
for (let round = 0; round < 4; round++) {
  for (const s of subj) {
    out.push(tests(s));
    if (typeof s == "string") { const rope = s + "-" + s + round, part = ("0123456789abcdefghijb" + s + s).slice(4, 28 + s.length); out.push(tests(rope), tests(part), String(pick(round & 1 ? DIGIT : /b$/, s))); }
  }
  if (round == 0) { DIGIT.lastIndex = 3; let n = 0; (FIRST as any).lastIndex = { valueOf() { n++; return 9; } }; out.push(tests("b1"), String(n)); (ANCH as any).lastIndex = "1"; }
  if (round == 1) { (DIGIT as any).tag = 1; Object.freeze(FRZ); (UNI as any).exec = function (s: string) { out.push("own exec " + s); return null; }; }
  if (round == 2) { (RegExp.prototype as any).extra = 1; Object.setPrototypeOf(ANCH, { test() { return "proto"; } }); out.push(String((ANCH as any).test("ab"))); }
}
class R extends RegExp { exec(s: string) { out.push("R.exec"); return super.exec(s); } }
out.push(String(pick(new R("\\d"), "a1")), String(pick(new RegExp("\\d"), "a1")), String(pick(/\d/y, "a1")));
let h = 0; for (const s of out) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(out.length, h);
console.log(out.join("\n"));
