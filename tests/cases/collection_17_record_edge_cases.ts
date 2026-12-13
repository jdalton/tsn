// Test Record edge cases: integer-like keys sorted first, numeric keys, delete/in/for-in, missing keys with ?? || ! and string concatenation, compound assignment, nesting and spread.
interface Item { name: string; qty: number }
interface Bag { [key: string]: number }
const d: Record<string, number> = { b: 1, "10": 2, a: 3, 2: 4, "01": 5, "-1": 6, "4294967295": 7, "4294967294": 8, "1.5": 9 };
console.log(Object.keys(d).join(","));
console.log(Object.values(d).join(","));
for (const k in d) console.log("in", k, d[k]);
for (const [k, v] of Object.entries(d)) console.log("ent", k, v);
console.log(Object.entries(d).length, "b" in d, "zz" in d, 10 in d);
delete d["10"]; delete d.b; delete d["nope"];
console.log(Object.keys(d).join(","), d.a, d["2"], d[2]);
d.b = 100; d[10] = 200; d["x" + 1] = 300;
console.log(Object.keys(d).join(","));
d.a += 5; d["a"] *= 2; d.a++; ++d["a"]; d.a -= 1; d.a %= 7; d.a /= 2;
console.log(d.a, d["a"]--, d.a);
const miss = "missing";
console.log(d[miss] ?? -1, d[miss] === undefined, d[miss] !== undefined, d[miss] == null, d.a === 1.5);
console.log(d[miss] || 7, d.b || 7, !d[miss], !d.b, d[miss] ? "y" : "n", d.b ? "y" : "n");
console.log("s:" + d[miss], `t:${d[miss]} ${d.b}`, d[miss], String(d[miss]));
if (d[miss]) console.log("no"); else console.log("else");
if (!d[miss]) d[miss] = 1;
d[miss] ??= 50; d["m2"] ??= 51;
console.log(d[miss], d.m2);
function look(k: string): number | undefined { return d[k]; }
function show(v: number | undefined): string { return v === undefined ? "U" : "N" + v; }
const maybe = look("never"); console.log(show(d["never"]), show(d.b), look("b"));
console.log(maybe, maybe === undefined);
const seenFlags: Record<string, boolean> = {};
for (const w of ["a", "b", "a", "c", "b"]) { if (seenFlags[w]) console.log("dup", w); seenFlags[w] = true; }
console.log(seenFlags["a"] || false, seenFlags["q"] || false, Object.keys(seenFlags).length);
const names: Record<string, string> = {};
names["x"] = "ex"; names["x"] += "!"; names.y = "why";
console.log(names.x + names.y, names["z"] + "?", names.x.length, names["x"].toUpperCase(), names["z"] ?? "dz", names["z"] || "oz");
const cnt: Record<number, number> = {};
for (const n of [5, 3, 5, 1.5, 3, 5, 100, -2]) cnt[n] = (cnt[n] ?? 0) + 1;
console.log(Object.keys(cnt).join(","), cnt[5], cnt[1.5]);
for (const k in cnt) { if (k === "3") delete cnt[5]; if (k === "100") cnt[999] = 1; console.log("k", k); }
const groups: Record<string, Item[]> = {};
function addItem(g: string, it: Item): void { if (!(g in groups)) groups[g] = []; groups[g].push(it); }
for (let i = 0; i < 100; i++) addItem("g" + (i % 4), { name: "it" + i, qty: i });
for (const g of Object.keys(groups)) { let q = 0; for (const it of groups[g]) q += it.qty; console.log(g, groups[g].length, q, groups[g][0].name); }
const items: Record<string, Item> = {};
function mk(i: number): Item { return { name: "n" + i, qty: i }; }
for (let i = 0; i < 50; i++) items["i" + i] = mk(i);
items["i3"].qty += 1000;
console.log(items["i3"].qty, items.i49.name, Object.values(items).length);
function total(b: Bag): number { let t = 0; for (const k in b) t += b[k]; return t; }
function build(n: number): Bag { const b: Bag = {}; for (let i = 0; i < n; i++) b["k" + i] = i; return b; }
console.log(total(build(1000)), total({ a: 1, b: 2 }), total({}));
const k2 = "dyn";
const lit: Bag = { [k2]: 1, [k2 + "2"]: 2, plain: 3, ...build(2), plain2: 4 };
console.log(Object.keys(lit).join(","), Object.values(lit).join(","));
const nested: Record<string, Record<string, number>> = { a: { x: 1 }, b: {} };
nested.b.y = 2; nested["c"] = { z: 3 };
for (const o in nested) for (const i in nested[o]) console.log(o, i, nested[o][i]);
class Store { data: Record<string, number> = {}; put(k: string, v: number): void { this.data[k] = v; } get(k: string): number { return this.data[k] ?? -1; } }
const st = new Store(); st.put("a", 1); console.log(st.get("a"), st.get("b"), Object.keys(st.data).length);
const opt: Record<string, number | undefined> = { a: 1, b: undefined };
console.log(opt.a, opt.b, opt.c, "b" in opt, "c" in opt, Object.keys(opt).join(","));
opt.b ??= 5; opt.a ??= 9; opt.d ??= 7;
console.log(opt.a, opt.b, opt.d);
const fns: Record<string, (n: number) => number> = { inc: (n) => n + 1 };
fns["dbl"] = (n) => n * 2;
console.log(fns.inc(1), fns["dbl"](4), typeof d);
