// Mixed evaluation-order cases: object literals, default parameters, generics, chained calls, getters, array methods, closures, exception interruption, out-of-bounds reads.
let seq = 0;
const trace: string[] = [];
function t(tag: string): number { seq += 1; trace.push(tag + seq); return seq; }
function flush(label: string): void { console.log(label + ": " + trace.join(" ")); trace.length = 0; }
interface Opts { a: number; b?: number; c: string; }
function mk(a: number, b: number | undefined, c: string): Opts { return { a, b, c }; }
function sum3(a: number, b: number = t("default"), c?: number): number { return a + b + (c ?? 0); }
function id<T>(x: T): T { return x; }
function pair<A, B>(a: A, b: B): string { return String(a) + "/" + String(b); }
class Tree {
  kids: Tree[] = [];
  name: string;
  value: number;
  constructor(name: string, value: number) { this.name = name; this.value = value; }
  add(k: Tree): Tree { this.kids.push(k); return this; }
  get size(): number { t("size"); return this.kids.length; }
  static of(name: string, v: number): Tree { t("of"); return new Tree(name, v); }
}
// Object literals, optional fields, default parameters.
const o = mk(t("a"), t("b") > 100 ? undefined : t("b2"), "c" + t("c"));
flush("mk"); console.log(o.a, o.b, o.c);
console.log(sum3(t("x")), sum3(t("x"), t("y")), sum3(t("x"), undefined, t("z")));
flush("sum3");
// Generic calls, nesting.
console.log(pair(id(t("p")), id("s" + t("q"))), id(pair(t("r"), t("s"))));
flush("generic");
// Chained methods, static methods, getters, new.
const root = Tree.of("root", t("v")).add(new Tree("k" + t("n"), t("w"))).add(Tree.of("z", t("u")));
flush("chain");
console.log(root.size + root.kids[t("i") - seq].value + root.size, root.kids.length);
flush("getter");
// Array methods and indexing.
const xs: number[] = [];
xs.push(t("p1"), xs.length, t("p2"));
xs[xs.length] = t("idx") + xs.length;
xs[0] += t("cmp") + xs[0];
console.log(xs.join(","), xs.indexOf(t("find")), xs.slice(t("s1") - seq, t("s2")).length);
flush("array");
// Closures, ternary, logical operations, templates.
const fns = [(): number => t("f0"), (): number => t("f1")];
console.log(fns[0]() + fns[1]() * 2, `${fns[1]()}-${t("mid") > 0 ? fns[0]() : 0}-${seq}`, (t("l") > 0 && t("r") > 0) || t("no") > 0);
flush("closure");
// Exception interruption: the later arguments must not be evaluated.
function boom(): number { t("boom"); throw new Error("stop"); }
try { console.log(pair(t("before"), boom()), t("after")); } catch (e) { flush("throw"); }
try { xs[t("i2") - seq] = boom() + t("never"); } catch (e) { flush("throw2"); }
try { root.add(Tree.of("q", boom())).add(Tree.of("r", t("no"))); } catch (e) { flush("throw3"); }
console.log(xs.length, root.kids.length);
// Mixing nullable variables and out-of-bounds reads.
const words = "alpha beta".split(" ");
const w2 = words[t("w") - seq + 2];
console.log(w2 === undefined ? "none" + t("n") : w2, (words[5] ?? "dflt" + t("d")) + (words[0] ?? "s" + t("skip")));
flush("opt");
