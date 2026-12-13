// Several static/instance members of Symbol:
// - Symbol.for(key): a global registry; the same key always gives the same symbol (different keys and Symbol(key) are each new);
// - String(sym) and sym.toString() are both "Symbol(description)", or "Symbol()" when there is no description;
// - sym.description: the description string when present (Symbol("") is an empty string), or undefined when there is none.
const a: symbol = Symbol.for("k");
const b: symbol = Symbol.for("k");
const c: symbol = Symbol.for("other");
console.log(String(a));
console.log(a === b, a === c);
console.log(String(c));
console.log(a.description === "k", c.description === "other");
// Not the same thing as Symbol(key): that one is new every time and does not go into the registry.
const d: symbol = Symbol("k");
console.log(String(d), d === a, d.description === "k");
const e: symbol = Symbol("k");
console.log(d === e);
// toString() is the same as String().
console.log(a.toString(), d.toString());
// No description: Symbol()'s description is undefined, Symbol("")'s is an empty string.
const noDesc: symbol = Symbol();
console.log(String(noDesc), noDesc.toString());
console.log(noDesc.description === undefined, noDesc.description);
const empty: symbol = Symbol("");
console.log(String(empty), empty.description === "", empty.description === undefined);
// An empty-string key can also be registered.
const f1: symbol = Symbol.for("");
const f2: symbol = Symbol.for("");
console.log(f1 === f2, String(f1), f1.description === "");
// Descriptions containing parentheses, spaces, and non-ASCII.
const g: symbol = Symbol.for("a b(c)");
console.log(String(g));
const h: symbol = Symbol("汉字");
console.log(String(h), h.description === "汉字");
// String concatenation, template strings, typeof.
console.log("x" + String(a), "y" + d.toString(), typeof a, typeof d);
// Put into arrays, used as function arguments (a symbol's identity is recognized by pointer).
const syms: symbol[] = [a, b, d];
console.log(syms.length, syms[0] === syms[1], syms[1] === syms[2]);
const pick = (s: symbol): string => String(s);
console.log(pick(a), pick(noDesc));
// Using a registry symbol as a "marker": set it once, then fetching by the same key still yields the same one.
const tag = Symbol.for("tsn.api05.tag");
const tags: symbol[] = [tag];
console.log(tags.indexOf(Symbol.for("tsn.api05.tag")));
