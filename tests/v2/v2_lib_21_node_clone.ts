export {};
// structuredClone: deep copies with shared references and cycles, the built-in types, DataCloneError
const shared = { s: 1 };
const src: any = { n: 1, str: "x", big: 10n, nested: { a: [1, , 3], shared }, again: shared, u: undefined, nul: null };
src.self = src;
const c = structuredClone(src);
console.log(c !== src, c.nested !== src.nested, c.nested.a, 1 in c.nested.a, c.again === c.nested.shared, c.self === c, c);
const d = new Date(86400000);
const m = new Map<unknown, unknown>([["k", { v: 1 }], [d, "date"]]);
const s = new Set([1, "two", d]);
const cm = structuredClone(m), cs = structuredClone(s), cd = structuredClone(d);
console.log(cm, cs, cd instanceof Date, cd.getTime(), cd !== d, cm.get("k") !== m.get("k"));
const re = /ab+c/gi;
re.lastIndex = 3;
const cr = structuredClone(re);
console.log(cr, cr.flags, cr.lastIndex, cr !== re);
class P { x = 1; get y() { return 2; } method() { return 3; } }
const cp = structuredClone(new P());
console.log(cp, cp instanceof P, Object.getPrototypeOf(cp) === Object.prototype);
const err = new RangeError("bad", { cause: { why: 1 } });
const ce = structuredClone(err);
console.log(ce instanceof RangeError, ce.name, ce.message, ce.cause, ce !== err);
const de = structuredClone(new DOMException("m", "AbortError"));
console.log(de instanceof DOMException, de.name, de.message, de.code);
for (const bad of [Symbol("q"), new WeakMap(), new WeakSet(), Promise.resolve(1)] as unknown[]) {
  try { structuredClone(bad); } catch (e) { console.log((e as DOMException).name, (e as DOMException).message, (e as DOMException).code); }
}
try { (structuredClone as any)(); } catch (e) { console.log((e as any).code); }
const arr: any = [1, 2];
arr.extra = "e";
console.log(structuredClone(arr), structuredClone([undefined, null, -0, NaN]), Object.is(structuredClone(-0), -0));
console.log(structuredClone("str"), structuredClone(5), structuredClone(true), structuredClone(undefined));
