// RegExp literals used once by a built-in share one object per site (src/emit_c.rs regexp_share, rt/tsn2_regex.h
// tsn2_regexp_lit_sh; under opt seal): every evaluation must still look like a new object
function tg(s: string): boolean { return /a/g.test(s); }
function ty(s: string): number | undefined { return /a/y.exec(s)?.index; }
const out: unknown[] = [];
for (let i = 0; i < 3; i++) out.push(tg("aa"), tg("aa"), ty("ab"), ty("ab"));
console.log(out.join(" "));   // lastIndex starts at 0 each time: true true 0 0 ...
function cnt(s: string): number { return (s.match(/a/g) || []).length; }
function sp(s: string): string[] { return s.split(/,\s*/); }
function se(s: string): number { return s.search(/b/g); }
function ry(s: string): string { return s.replace(/a/y, "X"); }
function ra(s: string): string { return s.replaceAll(/a/g, "-"); }
for (let i = 0; i < 2; i++) console.log(cnt("banana"), sp("a, b,c").join("|"), se("aab"), ry("aab"), ry("baa"), ra("banana"));
// a replacer that evaluates the same literal again
function deep(s: string, d: number): string { return s.replace(/x/g, () => (d > 0 ? "[" + deep("x.x", d - 1) + "]" : "y")); }
console.log(deep("x-x", 2));
// a non-string argument whose conversion evaluates the literal again (g: not shared)
let depth = 0;
function ex(x: any): number | undefined { return /a/g.exec(x)?.index; }
const conv = { toString() { if (depth++ === 0) console.log("inner", ex("ba")); return "xxa"; } };
console.log("outer", ex(conv));
// custom properties: the literal is used more than once, never shared
function cp(): number { const re: any = /a/; re.count = (re.count ?? 0) + 1; return re.count; }
console.log(cp(), cp(), cp());
// identity: the literal escapes
function id(): RegExp { return /a/; }
console.log(id() === id(), id().lastIndex);
// a global literal kept in a variable and looped over with exec
function all(s: string): number[] { const re = /\d+/g; const r: number[] = []; let m; while ((m = re.exec(s))) r.push(+m[0]); return r; }
console.log(all("a1b22c333").join(","), all("x9").join(","));
// a replacer callback that throws, then the literal again
function th(s: string): string { return s.replace(/q/g, () => { throw new Error("boom"); }); }
try { th("aqa"); } catch (e) { console.log((e as Error).message); }
console.log(th("none"), tg("xa"), tg("xa"));
// the receiver made in an earlier block (a parameter, a value made before a branch), the literal in a later one
function dm(v: string, n: number): string {
  const s = v + "!";
  let t = "";
  if (n > 0) t = s.replace(/a/y, "b") + v.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  else t = s.match(/!/g)!.length + ":" + v.split(/</).join("|");
  return t;
}
for (const w of ["a&<", "x<y", "aa"]) console.log(dm(w, 1), dm(w, 0));
