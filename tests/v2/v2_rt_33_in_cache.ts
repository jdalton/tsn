// `k in o` through the [[Get]] cache: absent / own / inherited keys, symbols, changes to prototypes between checks, functions,
// arrays, typed arrays, Map size, errors, proxies, getters
const sym = Symbol("s"), sym2 = Symbol.for("1x");
const out: unknown[] = [];
const proto: any = { a: 1 };
const o: any = Object.create(proto);
o.b = 2;
for (let r = 0; r < 3; r++) out.push("a" in o, "b" in o, "c" in o, sym in o, "toString" in o, "__proto__" in o);
proto.c = 3; out.push("c" in o);
delete proto.a; out.push("a" in o);
proto[sym] = 1; out.push(sym in o, sym2 in o);
Object.setPrototypeOf(proto, null); out.push("toString" in o, "c" in o);
const d = new Date(0);
for (let r = 0; r < 2; r++) out.push("getTime" in d, sym in d, "x" in d);
(Date.prototype as any).x = 1; out.push("x" in d); delete (Date.prototype as any).x; out.push("x" in d);
function f() {}
out.push("prototype" in f, "name" in f, "length" in f, "call" in f, "nope" in f, "name" in Object.create(f), "prototype" in Object.create(f));
const a = [1, , 3];
out.push(0 in a, 1 in a, "1" in a, "length" in a, "push" in a, "x" in a);
const ta = new Uint8Array(4);
out.push(2 in ta, 9 in ta, "length" in ta, "subarray" in ta);
const m = new Map();
out.push("get" in m, "nope" in m);
const e = new Error("x");
out.push("message" in e, "nope" in e);
const p = new Proxy({}, { has: (_t, k) => k === "magic" });
out.push("magic" in p, "other" in p, "magic" in Object.create(p));
const g = { get z() { return 1; } };
out.push("z" in g, "z" in Object.create(g));
class C { static s = 1; m() {} }
out.push("s" in C, "m" in new C(), "m" in C, "prototype" in C);
try { out.push("a" in (1 as any)); } catch (err) { out.push((err as Error).constructor.name); }
console.log(out.join(","));
