// `length` as an ordinary key of plain objects and class instances (bn.js's `this.length`), through the caches
// (docs/REPORT-v2slow.md §3), next to the lengths that are not keys: arrays, strings, functions, typed arrays, arguments.
export {};
function show(...a: unknown[]) { console.log(a.map(x => typeof x == "object" && x !== null ? JSON.stringify(x) : String(x)).join(" ")); }
class BN { words: number[]; length: number; constructor(n: number) { this.words = [n & 0xffff, n >>> 16]; this.length = this.words[1] ? 2 : 1; }
  strip() { while (this.length > 1 && this.words[this.length - 1] === 0) this.length--; return this; } }
function len(x: any) { return x.length; }
const things: any[] = [new BN(5), new BN(1 << 20), [1, 2, 3], "four", { length: 7 }, { length: "eight", other: 1 }, function (a: any, b: any) {}, new Uint8Array(9),
  { get length() { return 10; } }, Object.create({ length: 11 }), {}, 12, Object.create([1, 2]), Object.create(new String("abc")), true, new Map(), Object.assign([], { x: 1 })];
for (let r = 0; r < 3; r++) show(things.map(len));
const b = new BN(70000); let t = 0; for (let i = 0; i < 1000; i++) { b.length = (i % 5) + 1; t += len(b) + b.length; } show(t, b.strip().length);
const o: any = { a: 1 }; show(len(o)); o.length = 3; show(len(o)); delete o.length; show(len(o)); o.length = 4; show(len(o), Object.keys(o));
const p: any = { length: 1 }; const c: any = Object.create(p); show(len(c)); p.length = 2; show(len(c)); c.length = 3; show(len(c), len(p)); delete c.length; show(len(c));
Object.defineProperty(p, "length", { get() { return 99; }, configurable: true }); show(len(c), len(p));
(function (this: any, ..._a: number[]) { show(len(arguments)); })(1, 2, 3);
const fr: any = Object.freeze({ length: 5 }); show(len(fr)); try { fr.length = 6; } catch (e) { show((e as Error).constructor.name); } show(len(fr));
const arrLike: any = { length: 2, 0: "a", 1: "b" }; show(Array.prototype.join.call(arrLike, "+"), Array.from(arrLike), len(arrLike));
for (const k of ["length", "size"]) { const q: any = { length: 1, size: 2 }; show(q[k], len(q)); }
