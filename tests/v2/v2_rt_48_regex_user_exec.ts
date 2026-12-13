// String.prototype.replace / replaceAll / match with a RegExp whose `exec` is not the built-in one (an own property, a
// subclass's method, one that changes between calls): the spec's RegExpExec through it (rt/tsn2_regex.h *_spec) —
// results that are arrays or plain objects, odd lengths / indices / captures, groups, empty matches, throwing exec.
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
function run(name: string, f: () => unknown): void {
  let v: unknown;
  try { v = f(); } catch (e) { v = "throws " + (e as Error).constructor.name + ": " + (e as Error).message; }
  out.push(name + " " + j(v));
}
class Upper extends RegExp {
  exec(s: string): RegExpExecArray | null {
    const m = super.exec(s);
    if (m) m[0] = m[0].toUpperCase();
    return m;
  }
}
class Log extends RegExp {
  calls = 0;
  exec(s: string): RegExpExecArray | null { this.calls++; return super.exec(s); }
}
const subjects = ["abc abd", "", "aaa", "x-1 y-22 z-333", "日本 a1 b2", "no match here"];
for (const s of subjects) {
  run("upper.g " + j(s), () => s.replace(new Upper("a(b)?", "g"), "[$&|$1|$2|$$|$`|$']"));
  run("upper " + j(s), () => s.replace(new Upper("a(b)?"), (m, p1, pos, str) => `<${m},${p1},${pos},${str.length}>`));
  run("upper.match.g " + j(s), () => s.match(new Upper("\\w", "g")));
  run("upper.match " + j(s), () => j(s.match(new Upper("(?<l>[a-z])(\\d)?"))));
  run("upper.replaceAll " + j(s), () => s.replaceAll(new Upper("[a-z]", "g"), "<$&>"));
  const L = new Log("(?<w>\\w)-?(\\d*)", "g");
  run("log " + j(s), () => [s.replace(L, "$<w>:$2;"), L.calls, L.lastIndex]);
  const E = new Log("", "g");
  run("log.empty " + j(s), () => [s.replace(E, "|"), E.calls, s.match(E), E.lastIndex]);
}
// own exec returning plain objects
const fake = /x/g;
let k = 0;
Object.defineProperty(fake, "exec", {
  value: function (this: RegExp, s: string) {
    if (k >= 3) { k = 0; return null; }
    k++;
    return { 0: "x" + k, 1: k === 2 ? undefined : k * 10, length: k === 3 ? 1 : 3, index: k * 2 - 1.5, groups: k === 1 ? { n: "N" } : undefined };
  },
  configurable: true,
});
run("fake.replace", () => "0123456789".replace(fake, "[$&|$1|$2|$<n>|$3]"));
run("fake.fn", () => "0123456789".replace(fake, (...a: unknown[]) => j(a)));
run("fake.match", () => "0123456789".match(fake));
// index outside the string, a capture that is a number, groups null
const odd = /y/;
Object.defineProperty(odd, "exec", { value: () => ({ 0: 5, 1: 7, length: "2", index: 100, groups: null }) });
run("odd.str", () => "abc".replace(odd, "$1<$&>"));
run("odd.fn", () => "abc".replace(odd, (...a: unknown[]) => j(a)));
run("odd.match", () => j("abc".match(odd)));
// exec that is not an object / throws / exec removed again
const bad = /z/;
Object.defineProperty(bad, "exec", { value: () => 42, configurable: true });
run("bad.replace", () => "zz".replace(bad, "-"));
run("bad.match", () => "zz".match(bad));
Object.defineProperty(bad, "exec", { value: () => { throw new RangeError("boom"); }, configurable: true });
run("throw.replace", () => "zz".replace(bad, "-"));
delete (bad as any).exec;
run("restored", () => ["zz".replace(bad, "-"), "zz".match(bad)?.[0]]);
// exec that is not callable: the built-in one
const nc = /q(u)?/g;
Object.defineProperty(nc, "exec", { value: 7 });
run("noncallable", () => ["quq qq".replace(nc, "<$1>"), "quq".match(nc)]);
// lastIndex visible to the user exec, flags read from the object
const vis = /a/g;
const seen: unknown[] = [];
Object.defineProperty(vis, "exec", { value: function (this: RegExp, s: string) { seen.push(this.lastIndex); return RegExp.prototype.exec.call(this, s); } });
run("vis", () => ["banana".replace(vis, "o"), seen, "banana".match(vis), seen.length]);
console.log(out.join("\n"));
// test() through an exec that returns a primitive (the same message as Node's)
const bt = /t/;
Object.defineProperty(bt, "exec", { value: () => "yes" });
try { bt.test("t"); } catch (e) { console.log("test:", (e as Error).constructor.name, (e as Error).message); }
// search through a user exec: its result's index as it is, lastIndex saved and restored
const se = new Upper("b+", "g");
se.lastIndex = 3;
console.log("search:", "aabbb".search(se), se.lastIndex, "xyz".search(se), se.lastIndex);
const so = /s/;
Object.defineProperty(so, "exec", { value: function (this: RegExp) { this.lastIndex = 9; return { index: "7" }; } });
console.log("search own:", "s".search(so), so.lastIndex);
