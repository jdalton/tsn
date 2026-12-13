export {};
// Object.assign, object spread and rest: property order, getters and setters that change the objects while they are copied.
const log: string[] = [];
const sym = Symbol("sy"), sym2 = Symbol("sz");
function keys(o: any): string { return Reflect.ownKeys(o).map((k) => String(k) + "=" + String(Object.getOwnPropertyDescriptor(o, k)!.value)).join(","); }
function att(tag: string, f: () => any): void { let s: string; try { s = String(f()); } catch (e) { s = "!" + (e as Error).name + ":" + (e as Error).message; } log.push(tag + " " + s); }
class P { a = 1; #priv = 2; b = 3; get c() { return 4; } peek() { return this.#priv; } }
const srcs: any[] = [
  {}, { a: 1, b: 2 }, { b: 1, 2: "two", a: 3, 1: "one" }, { [sym]: "S", a: 1, [sym2]: 2, z: 0 }, new P(), [1, , 3], "str", 5, null, undefined, true, () => 1,
  Object.create({ inherited: 1 }, { own: { value: 1, enumerable: true }, hidden: { value: 2 } }), Object.freeze({ f: 1, g: 2 }), Object.assign(Object.create(null), { n: 1 }),
  { get g() { return "got"; }, set g(_v) { }, h: 1 }, { "00": 1, "-1": 2, "1.5": 3, "4294967295": 4, "4294967294": 5 }, { ["__proto__"]: 5, a: 1 }, new Map([[1, 2]]), new Uint8Array([7, 8]),
];
for (let r = 0; r < 2; r++) for (const s of srcs) {
  att("assign", () => keys(Object.assign({ a: 0, q: 9 }, s)));
  att("spread", () => keys({ q: 9, ...s, r: 8 }));
  att("spread2", () => keys({ ...s, ...s, a: "last" }));
  if (s != null) { att("rest", () => { const { a, ...rest } = s; return String(a) + "|" + keys(rest); }); att("rest0", () => { const { ...rest } = s; return keys(rest); }); }
}
att("null", () => Object.assign(null as any, {}));
// setters on the target; assignment to what cannot be assigned
class T { l: string[] = []; set a(v: any) { this.l.push("a" + v); } get b() { return 1; } }
att("setter", () => Object.assign(new T(), { a: 1, z: 2 }).l.join());
att("getter only", () => Object.assign(new T(), { z: 2, b: 2 }));
const fr = Object.freeze({ a: 1 }); att("frozen", () => Object.assign(fr, { a: 2 })); att("frozen2", () => Object.assign(fr, { n: 2 })); att("frozen0", () => keys(Object.assign(fr, {})));
const part: any = { ok: 0, set bad(_v: any) { throw new RangeError("no"); }, later: 0 }; att("throwing", () => Object.assign(part, { ok: 1, bad: 2, later: 3 })); log.push(part.ok + "," + part.later);
// the source changes while it is copied
att("delete", () => { const s: any = { get a() { delete s.b; return 1; }, b: 2, c: 3 }; return keys(Object.assign({}, s)); });
att("delete spread", () => { const s: any = { get a() { delete s.b; return 1; }, b: 2, c: 3 }; return keys({ ...s }); });
att("add", () => { const s: any = { get a() { s.added = 1; s.c = "new"; return 1; }, b: 2, c: 3 }; return keys(Object.assign({}, s)) + "/" + keys({ ...s }); });
att("hide", () => { const s: any = { get a() { Object.defineProperty(s, "b", { enumerable: false }); return 1; }, b: 2, c: 3 }; return keys(Object.assign({}, s)); });
att("to accessor", () => { const s: any = { get a() { Object.defineProperty(s, "b", { get: () => "acc", enumerable: true }); return 1; }, b: 2, c: 3 }; return keys(Object.assign({}, s)); });
att("by setter", () => { const s: any = { a: 1, b: 2, c: 3 }; const t: any = { set a(_v: any) { s.b = "changed"; delete s.c; } }; return keys(Object.assign(t, s)); });
att("freeze source", () => { const s: any = { get a() { Object.freeze(s); return 1; }, b: 2 }; return keys(Object.assign({}, s)); });
att("self", () => { const s: any = { a: 1, b: 2 }; return keys(Object.assign(s, s, { b: 3 }, s)); });
att("throwing getter", () => { const t: any = {}; try { Object.assign(t, { a: 1, get b() { throw new Error("g"); }, c: 2 }); } catch (e) { return (e as Error).message + keys(t); } return "?"; });
att("order", () => { const o: string[] = []; const s = { get a() { o.push("get a"); return 1; }, get b() { o.push("get b"); return 2; } }; const t = { set a(_v: any) { o.push("set a"); }, set b(_v: any) { o.push("set b"); } }; Object.assign(t, s); return o.join(); });
// the copy is its own object
const orig: any = { x: { y: 1 }, n: 1 }; const cp = { ...orig }; cp.n = 2; cp.x.y = 5; cp.extra = 1; log.push(keys(orig) + orig.x.y + keys(cp));
// values, entries, keys
for (const s of srcs) if (s != null) att("enum", () => Object.keys(s).join() + "|" + Object.values(s).map(String).join() + "|" + Object.entries(s).map(String).join(";"));
att("values delete", () => { const s: any = { get a() { delete s.b; return 1; }, b: 2, c: 3 }; return Object.values(s).join(); });
// Map and Set keys
const m = new Map<any, string>([[NaN, "nan"], [0, "zero"], [-0, "mzero"], ["1", "s1"], [1, "n1"], [true, "t"], [null, "nul"], [undefined, "und"], [10n, "big"], [sym, "sym"]]);
const o1 = {}, o2 = {}; m.set(o1, "o1");
log.push([NaN, 0 / 0, -NaN, Math.sqrt(-1), 0, -0, "1", 1, true, false, null, undefined, 10n, 5n + 5n, sym, sym2, o1, o2, "" + 1, 1.5].map((k) => m.get(k) + "/" + m.has(k)).join());
m.delete(0); m.delete(o1); log.push(String(m.has(-0)) + m.has(o1) + m.size); m.set(-0, "again"); log.push(Object.is([...m.keys()].pop(), 0) + [...m.values()].join());
const big = new Set<number>(); for (let i = 0; i < 900; i++) big.add(i * 0.5); for (let i = 0; i < 900; i += 3) big.delete(i * 0.5); let hits = 0; for (let i = -10; i < 1000; i++) if (big.has(i / 2)) hits++; log.push(hits + "," + big.size);
console.log(log.join("\n"));
