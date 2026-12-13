// the lean paths of exec / test (a RegExp as made, not global / sticky, a string argument, a number in lastIndex) and of
// replace with a string (the replacement built from the capture offsets): nothing may differ from the generic paths
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
// ---- test / exec: stateless only when nothing of the object can be seen ----
const d = /\d/, w = /(a)|(b)/, named = /(?<y>\d{4})-(?<m>\d\d)(?:-(?<d>\d\d))?/;
const subj = ["", "a", "7", "x7", "b", "2024-05", "2024-05-06", "é", "😀", "Ж 7", "a".repeat(40) + "9"];
for (const s of subj) {
  out.push(String(d.test(s)) + String(w.test(s)));
  const m = w.exec(s); out.push(m ? j([m[0], m[1], m[2], m.index, m.input, m.length, m.groups]) : "null");
  const n = named.exec(s); out.push(n ? j([n[0], n.index, n.groups, n.groups!.y, n.groups!.d]) : "null");
}
// lastIndex of a non-global RegExp: not read as a number, not written; an object's valueOf runs; a symbol throws
d.lastIndex = 5; out.push(String(d.test("12")), String(d.lastIndex), j(d.exec("x1")), String(d.lastIndex));
let calls = 0;
const lv = { valueOf() { calls++; return 3; } };
(d as any).lastIndex = lv; out.push(String(d.test("9")), String(calls), String(d.exec("9")![0]), String(calls), String((d as any).lastIndex === lv));
(d as any).lastIndex = "2"; out.push(String(d.test("9")), typeof d.lastIndex);
try { (d as any).lastIndex = Symbol("s"); out.push(String(d.test("9"))); } catch (e) { out.push((e as Error).constructor.name); }
d.lastIndex = 0;
// arguments that are not strings; missing argument
out.push(String(/undefined/.test(undefined as any)), String((/^\d+$/ as any).test(12)), String((/null/ as any).test(null)), String((/u/ as any).test()),
  j((/(\d)(\d)/ as any).exec(42)), j(/x/.exec({ toString() { return "axb"; } } as any)));
// global / sticky keep their state
const g = /a/g, y = /a/y;
out.push(String(g.test("aa")), String(g.lastIndex), String(g.test("aa")), String(g.lastIndex), String(g.test("aa")), String(g.lastIndex));
out.push(String(y.test("ba")), String(y.lastIndex)); y.lastIndex = 1; out.push(String(y.test("ba")), String(y.lastIndex), j(y.exec("baa")), String(y.lastIndex));
// a reshaped RegExp (own property, frozen, subclass, own exec) leaves the lean path
const own = /b/; (own as any).tag = 1; out.push(String(own.test("abc")), j(own.exec("abc")));
const fr = Object.freeze(/c/); out.push(String(fr.test("abc")), j(fr.exec("abc")));
class R extends RegExp { exec(s: string) { out.push("R.exec " + s); return super.exec(s); } }
const r = new R("b"); out.push(String(r.test("abc")), j(r.exec("abc")));
const ox = /q/; (ox as any).exec = (s: string) => { out.push("own exec " + s); return null; }; out.push(String(ox.test("q")));
// many captures (more than the inline buffer holds)
const big = new RegExp("(a)".repeat(20) + "(b)?");
out.push(j(big.exec("a".repeat(20))), String(big.test("a".repeat(19))), String(big.test("a".repeat(21) + "b")));
// d flag: indices
const di = /(?<k>b)(c)?/d.exec("abx")!; out.push(j([di.index, (di as any).indices, (di as any).indices.groups]));
// ---- replace with a string ----
const R1: [RegExp, string][] = [
  [/b/, "X"], [/b/g, "X"], [/(b)(c)?/g, "[$1|$2|$&|$`|$'|$$|$0|$3|$10|$01|$1x]"], [/(?<n>b)/g, "<$<n>|$<zz>|$<n|$>"], [/b/g, "$<n>"],
  [/(?:)/g, "-"], [/(?:)/gu, "-"], [/$/g, "!"], [/^/, "^"], [/\b/g, "|"], [/(b)|(c)/g, "$2$1"], [/[\ud800-\udfff]/g, "?"], [/./gu, "<$&>"],
  [/./gs, "$&$&"], [/b/gi, "Ж$&"], [new RegExp("(?<a>b)|(?<a>c)", "g"), "{$<a>}"], [/b/y, "Y"], [/a/gy, "Y"], [/x*/g, "_"], [/(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)(k)/, "$11-$10-$1-$011"],
];
const S1 = ["", "abc", "bbb", "aBcb", "a😀b", "ЖbЖ", "abcdefghijkl", "b".repeat(50), "aaab"];
for (const [re, rep] of R1) {
  const row: string[] = [];
  for (const s of S1) { re.lastIndex = 1; row.push(s.replace(re, rep) + "/" + re.lastIndex); }
  out.push(re.source + "/" + re.flags + " " + rep + " => " + j(row));
}
out.push("abcabc".replaceAll(/b/g, "$&$&"), "a-b-c".replaceAll(/-/g, "$'"), "xyz".replace(/y/, "$`$'"));
try { "a".replaceAll(/a/, "b"); } catch (e) { out.push((e as Error).message); }
// a replacement whose toString runs code (before the matches); a number; undefined
const rx2 = /a/g; rx2.lastIndex = 2;
out.push("aaa".replace(rx2, { toString() { out.push("ts " + rx2.lastIndex); return "$&b"; } } as any), String(rx2.lastIndex), "a1a".replace(/\d/, 7 as any), "aXa".replace(/X/, undefined as any));
// read-only lastIndex: a global replace throws, a non-global one does not write it
const ro = /a/g; Object.defineProperty(ro, "lastIndex", { writable: false });
try { out.push("aXa".replace(ro, "$&")); } catch (e) { out.push((e as Error).constructor.name); }
const ro2 = /a/; Object.defineProperty(ro2, "lastIndex", { writable: false, value: 1 }); out.push("aXa".replace(ro2, "[$&]"), String(ro2.lastIndex));
// the same sites with a function, for comparison
out.push("abcb".replace(/(b)(c)?/g, (m, a, b, i, s) => j([m, a, b, i, s])), "ab".replace(/(?<n>b)/, (...a) => j(a[a.length - 1])));
// two-byte subjects and replacements through one builder
out.push("ЖaЖ".replace(/a/g, "中$&"), "aaa".replace(/a/g, "é"), "éé".replace(/é/g, "$&e"), "😀".replace(/\ud83d/g, "$'"), "😀".replace(/\ud83d/gu, "x"));
console.log(out.join("\n"));
