// String.prototype.split / matchAll with a RegExp that is not as made (a subclass overriding exec / [Symbol.split] /
// [Symbol.matchAll] / [Symbol.species], an own exec) and with plain objects carrying the protocol methods: the spec's
// steps (rt/tsn2_regex.h tsn2_re_split_spec / tsn2_re_matchall_spec / tsn2_re_proto_call).
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
function run(name: string, f: () => unknown): void {
  let v: unknown;
  try { v = f(); } catch (e) { v = "throws " + (e as Error).constructor.name + ": " + (e as Error).message; }
  out.push(name + " " + j(v));
}
class Log extends RegExp {
  static seen: number[] = [];   // the lastIndex of every exec call (on the splitter / matcher the spec makes)
  calls = 0;
  exec(s: string): RegExpExecArray | null { this.calls++; Log.seen.push(this.lastIndex); return super.exec(s); }
}
const seen = (): number[] => Log.seen.splice(0);
class Upper extends RegExp {
  exec(s: string): RegExpExecArray | null {
    const m = super.exec(s);
    if (m) { m[0] = m[0].toUpperCase(); if (m.length > 1 && m[1] !== undefined) m[1] = "<" + m[1] + ">"; }
    return m;
  }
}
const subjects = ["a1b22c333", "", "xyz", "a,b,,c", "日本1語2"];
for (const s of subjects) {
  // the splitter is new Log(rx, "y") (species): its exec runs at each position
  const L = new Log("\\d+");
  run("log.split " + j(s), () => [s.split(L), L.calls, seen()]);
  run("log.split.lim " + j(s), () => [s.split(new Log("(\\d)"), 3), seen().length]);
  run("log.split.empty " + j(s), () => s.split(new Log("")));
  run("upper.split.caps " + j(s), () => s.split(new Upper("(\\d)|,")));
  // matchAll: the matcher is new Log(R, flags) with R's lastIndex
  const M = new Log("[a-z](\\d*)", "g");
  M.lastIndex = 1;
  run("log.matchAll " + j(s), () => [[...s.matchAll(M)].map((m) => [m[0], m[1], m.index]), M.calls, M.lastIndex, seen()]);
  run("log.matchAll.empty " + j(s), () => [...s.matchAll(new Log("", "gu"))].map((m) => m.index));
  run("upper.matchAll " + j(s), () => [...s.matchAll(new Upper("(\\d)", "g"))].map((m) => m[0] + m[1]));
}
// the exec of the splitter's instances counts, not the original's own exec (the splitter is a new object)
const own = /,/;
let ownCalls = 0;
Object.defineProperty(own, "exec", { value: function (this: RegExp, s: string) { ownCalls++; return RegExp.prototype.exec.call(this, s); } });
run("own.split", () => ["a,b,c".split(own), ownCalls]);
run("own.matchAll", () => { const g = /b/g; (g as any).exec = () => null; return [..."abcb".matchAll(g)].length; });
// an exec that returns made-up results: lastIndex decides where the pieces end
class Fake extends RegExp {
  exec(s: string): RegExpExecArray | null {
    const i = this.lastIndex;
    if (s[i] !== "-") return null;
    this.lastIndex = i + 2;
    return Object.assign(["--", "cap" + i], { index: i, input: s }) as unknown as RegExpExecArray;
  }
}
run("fake.split", () => "ab-cd-ef--g".split(new Fake("unused")));
run("fake.split.lim", () => "ab-cd-ef".split(new Fake("unused"), 2));
// species: back to RegExp, so the subclass's exec is not used
class NoSpecies extends Log { static get [Symbol.species]() { return RegExp; } }
const ns = new NoSpecies("b");
run("nospecies", () => ["abcabc".split(ns), [..."abcb".matchAll(new NoSpecies("b", "g"))].length, ns.calls, seen()]);
class BadSpecies extends RegExp {}
Object.defineProperty(BadSpecies, Symbol.species, { get: () => 42 });
run("badspecies", () => "abc".split(new BadSpecies("b")));
// [Symbol.split] / [Symbol.matchAll] overrides: called with the receiver and the limit
class MySplit extends RegExp {
  [Symbol.split](s: string, lim?: number): string[] { return ["custom", s, String(lim)]; }
}
run("mysplit", () => ["a b".split(new MySplit(" ")), "a b".split(new MySplit(" "), 7)]);
class SuperSplit extends RegExp {
  [Symbol.split](s: string, lim?: number): string[] { return super[Symbol.split](s.toUpperCase(), lim).reverse(); }
}
run("supersplit", () => "a1b2c".split(new SuperSplit("\\d")));
class MyAll extends RegExp {
  [Symbol.matchAll](s: string): any { return ["m:" + s][Symbol.iterator](); }
}
run("myall", () => [..."abc".matchAll(new MyAll("b", "g"))]);
run("myall.nonglobal", () => [..."abc".matchAll(new MyAll("b"))]);
run("log.nonglobal", () => [..."abc".matchAll(new Log("b"))]);
// plain objects with the protocol methods, and without (split: the separator's string)
const splitter = { [Symbol.split](s: string, lim: number) { return [s.length, lim]; } };
run("obj.split", () => "hello".split(splitter as any, 3));
run("obj.tostring", () => "a;b;c".split({ toString() { return ";"; } } as any));
const matcher = { [Symbol.matchAll](s: string) { return [s, s][Symbol.iterator](); } };
run("obj.matchAll", () => [..."hi".matchAll(matcher as any)]);
// the built-ins are there, as Node has them
run("builtins", () => [typeof (RegExp.prototype as any)[Symbol.split], (RegExp.prototype as any)[Symbol.split].name,
  (RegExp.prototype as any)[Symbol.split].length, (RegExp.prototype as any)[Symbol.matchAll].name,
  (RegExp.prototype as any)[Symbol.matchAll].length, (RegExp as any)[Symbol.species] === RegExp,
  (Log as any)[Symbol.species] === Log]);
run("direct", () => [RegExp.prototype[Symbol.split].call(/-/, "a-b-c", 2), [...RegExp.prototype[Symbol.matchAll].call(/\d/g, "a1b2")].map((m: any) => m[0])]);
// a plain RegExp keeps its built-in path
run("plain", () => ["a1b2c3".split(/\d/), "a1b2c3".split(/(\d)/, 4), [..."a1b2".matchAll(/\d/g)].map((m) => m.index)]);
console.log(out.join("\n"));
