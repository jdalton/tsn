// sites whose RegExp the compiler predicts (a literal of the function, a module constant stored once): the matcher is
// called directly behind a compare of the object's matcher; whatever the object really is, nothing may differ
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
const DIGIT = /\d/, WORD = /(\w+)\s(?<b>\w+)?/, HASH = /#/g, PLUS = /\+/g, FIRST = /b/, CAP = /(a)(b)?/g, EMPTY = /(?:)/g, UNI = /./gu, IC = /k/gi, FRZ = /a|7/;
const subj = ["", "a", "7", "x7", "ab cd", "a#b#c", "#", "1+1+", "bbb", "KkK", "é7", "😀 a#", "Ж b", "a".repeat(40) + "9 z#+b"];
function tests(s: string): string { return String(DIGIT.test(s)) + String(FIRST.test(s)) + String(/^a/.test(s)) + String(/z$/i.test(s)) + String(FRZ.test(s)) + s.replace(FRZ, "f"); }
function execs(s: string): string { const m = WORD.exec(s), n = /(\d)|(b)/.exec(s); return (m ? j([m[0], m[1], m[2], m.index, m.input, m.groups]) : "null") + (n ? j([...n, n.index]) : "null"); }
function matches(s: string): string { const m = s.match(WORD), n = s.match(/(#)|(\+)/); return (m ? j([m[0], m.index, m.groups!.b]) : "null") + (n ? j([...n, n.index, n.input!.length]) : "null"); }
function repl(s: string): string {
  return [s.replace(HASH, "%23"), s.replace(PLUS, " ").replace(FIRST, "[$&$`]"), s.replace(CAP, "<$1|$2>"), s.replace(EMPTY, "-"), s.replace(UNI, "$&$&"), s.replace(IC, "q"),
    s.replaceAll(HASH, "$$"), s.replace(/c|d/, "!"), s.replace(/(?<x>\d)/g, "{$<x>}")].join("\u0001");
}
// anything as the subject / the replacement
function anyv(v: any, r: any): string {
  let o: string[] = [];
  try { o.push(String(DIGIT.test(v)), j(WORD.exec(v))); } catch (e) { o.push((e as Error).constructor.name); }
  try { o.push(j(v.match(WORD)), String(v.replace(HASH, r)), String(v.replace(FIRST, r))); } catch (e) { o.push((e as Error).constructor.name); }
  return o.join("|");
}
for (let round = 0; round < 3; round++) {
  for (const s of subj) {
    out.push(tests(s), execs(s), matches(s), repl(s));
    // ropes and substrings of longer strings
    const rope = s + "-" + s + "#" + round, part = ("0123456789abcdefghij b#+" + s + s).slice(3, 30 + s.length);
    out.push(tests(rope), execs(rope), matches(rope), repl(rope), tests(part), execs(part), matches(part), repl(part));
  }
  out.push(anyv(12, "n"), anyv("a# b 1", 5), anyv("a# b 1", (m: string) => "<" + m + ">"), anyv({ toString() { return "q 7#b"; }, match: (r: RegExp) => "own match", replace: (a: any, b: any) => "own replace" }, "x"),
    anyv(null, "x"), anyv(undefined, "x"), anyv(["b#", 3], "$&$&"), anyv("b#", { toString() { return "T"; } }), anyv("##", undefined));
  // the state of the objects: lastIndex of the global ones is written 0 by replace, never read; of the others not touched
  out.push([HASH.lastIndex, PLUS.lastIndex, CAP.lastIndex, DIGIT.lastIndex, FIRST.lastIndex].join(","));
  if (round == 0) {
    HASH.lastIndex = 2; (DIGIT as any).lastIndex = 7; FIRST.lastIndex = 1;
    let calls = 0; (WORD as any).lastIndex = { valueOf() { calls++; return 1; } };
    out.push(execs("ab cd"), matches("ab cd"), String(calls), "a#b".replace(HASH, "!"), String(HASH.lastIndex), String(DIGIT.lastIndex), tests("b7"));
  }
  if (round == 1) {
    // reshaped objects leave the direct path: an own property, an own exec, a frozen one
    (FIRST as any).tag = 1; (DIGIT as any).exec = function (s: string) { out.push("own exec " + s); return null; };
    Object.freeze(FRZ);
    out.push(tests("b7"), anyv("a+b#", "x"), "a#b".replace(HASH, "!"), "a+b".replace(FIRST, "!"));
    out.push(repl("a#+b"));
  }
}
// the same code on another RegExp than the predicted one (the prediction is the site's most likely object, not a fact)
function pick(re: RegExp, s: string): string { return String(re.test(s)) + j(re.exec(s)) + j(s.match(re)) + s.replace(re, "<$&>"); }
const P1 = /a+/;
function viaLocal(s: string, n: number): string { const re = n == 0 ? P1 : n == 1 ? /a+/ : n == 2 ? /a+/g : n == 3 ? new RegExp("a+") : n == 4 ? /b+/ : /a+/y; return String(re.test(s)) + s.replace(re, "<$&>") + re.lastIndex; }
for (let n = 0; n < 6; n++) out.push(viaLocal("caab aab", n), pick(n & 1 ? P1 : /a+/g, "xaay"));
// a module variable stored once whose literal is evaluated many times; one stored twice
function mk(i: number): RegExp { const r = /(x)(y)?/; (r as any).n = i; return r; }
let V2 = /one/; function useV2(s: string): string { return String(V2.test(s)) + s.replace(V2, "1"); }
out.push(useV2("one two")); V2 = /two/; out.push(useV2("one two"));
for (let i = 0; i < 3; i++) { const r = mk(i); out.push(j(r.exec("zxy")), String((r as any).n)); }
// many captures: no direct call (the offsets would not fit), same answers
const MANY = /(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)(k)(l)(m)(n)(o)(p)(q)/;
function many(s: string): string { return String(MANY.test(s)) + j(MANY.exec(s)) + s.replace(MANY, "$17$1"); }
out.push(many("abcdefghijklmnopq"), many("abc"));
// a RegExp subclass and RegExp.prototype changed later: the sites above still answer as Node does
class R2 extends RegExp { exec(s: string) { out.push("R2.exec"); return super.exec(s); } }
function pick2(re: RegExp, s: string): string { return String(re.test(s)) + j(re.exec(s)) + String(P1.test(s)); }
out.push(pick2(new R2("a+"), "baab"), pick2(P1, "baab"));
// a global RegExp with an own property (lastIndex is no longer in the object's first slot): replace writes it where it is
const OWN = /#/g; (OWN as any).tag = "t"; const OWN2 = /b/; (OWN2 as any).tag = "u"; (OWN2 as any).lastIndex = { valueOf() { out.push("valueOf"); return 0; } };
out.push("a#b#".replace(OWN, "!"), String(OWN.lastIndex), (OWN as any).tag, "abb".replace(OWN2, "!"), (OWN2 as any).tag, j("a#b#".match(OWN)), String(OWN.test("#")), String(OWN.lastIndex));
// results only tested and read at constant indices: no result array is made where the prediction holds; the same answers
const DUR = /^(-?(?:\d+)?\.?\d+) *(ms|s|m|h)?$/i, KV = /(\w+)=(\w*)(;)?/;
function dur(s: string): string { const m = DUR.exec(s); if (!m) return "none"; const n = parseFloat(m[1]); const t = (m[2] || "ms").toLowerCase(); return n + t + m[0].length; }
function kv(s: any): string { const m = s.match(KV); return m ? m[1] + ":" + m[2] + ":" + m[3] + ":" + (m[3] === undefined) : "-"; }
function kv2(s: string): string { const m = KV.exec(s); if (m === null) return "-"; let o = ""; for (let i = 0; i < 2; i++) o += m[1] + (m != null ? m[2] : "?"); const n = /(\d)(\d)?/.exec(m[2]); return o + (n ? n[1] + n[2] + m[1] : "") + m[0]; }
function esc(s: string): unknown { const m = KV.exec(s); return m && m[1] ? m : null; }   // (the result leaves: a real array)
function idx(s: string): string { const m = KV.exec(s); return m ? m[1] + m.index + m.length : "-"; }
function idx2(s: string): string { const m = KV.exec(s); return m ? m[1] + m.index + String(m.groups) + (m.groups === undefined) : "-"; }
const NAMED = /^(?<value>-?\d*\.?\d+) *(?<unit>ms|s|m|h)?(?<unit2>x)?$/i;
function named(s: string): string { const match = NAMED.exec(s); if (!match?.groups) return "NaN"; const { value, unit = "ms" } = match.groups as { value: string; unit: string | undefined }; return value + "/" + unit.toLowerCase() + "/" + j(match.groups) + (match.groups === match.groups) + Object.keys(match.groups) + match.index; }
function named2(s: string): string { const g = s.match(NAMED)?.groups; return g ? g.value + g.unit + ("unit2" in g) + Object.getPrototypeOf(g) : "none"; }
function nullget(s: string): string { try { const m = KV.exec(s); return String(m!.index) + m!.groups; } catch (e) { return (e as Error).message; } }
function nullget2(s: string): string { try { const m = KV.exec(s); return String(m![1]); } catch (e) { return (e as Error).message; } }
function oob(s: string): string { const m = KV.exec(s); return m ? String(m[4]) + m[1] : "-"; }   // (an index outside the captures)
for (let round = 0; round < 3; round++) {
  for (const s of ["", "5", "1.5h", "-3 S", "x", "a=1", "k=;", "zz k2=v9; b=2", "é a=b", "😀 q=7;", "a=12", "ab=cd".repeat(9), ("0123456789abcdefghij b#+ k=v;").slice(3), "10 m" + ""]) {
    out.push(dur(s), kv(s), kv2(s), j(esc(s)), idx(s), oob(s), dur(s + "\u2028"), kv("-" + s + "="), idx2(s), named(s), named2(s), nullget(s), nullget2(s));
  }
  for (const v of [12, { toString() { return "o=p"; }, match: (r: RegExp) => ["m0", "m1", "m2"] }, ["x=y;"], null, new String("w=x")]) {
    try { out.push(kv(v)); } catch (e) { out.push((e as Error).constructor.name); }
  }
  if (round == 0) { (KV as any).lastIndex = { valueOf() { out.push("valueOf"); return 2; } }; }
  if (round == 1) { (DUR as any).extra = 1; (NAMED as any).extra = 2; KV.lastIndex = 0; Object.freeze(KV); }
}
let h = 0; for (const s of out) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(out.length, h);
console.log(out.join("\n"));
(RegExp.prototype as any).test = function () { return "patched"; };
console.log(String(DIGIT.test("1")), tests("7"));
