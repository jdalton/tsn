// An element of an array literal that nothing else sees, `[a, b, c][k]` (lir_opt.rs lit_pick_plan, rt/tsn2_opt.h
// tsn2p_lit_pick): indices in range, out of range, fractional, negative, -0, NaN, string and symbol keys, `length`, an
// object key whose toString runs after the elements, getters on Array.prototype that see the array as `this`, holes made by
// the program (none: literals with holes or spreads keep the array), and elements with side effects in their order.
const log: string[] = [];
const fx = (s: string, v: any) => { log.push(s); return v; };
function pickNum(h: number, k: number) {
  const a = h * 2, b = h + 1, c = h - 3;
  return [a, b, c, b, a, c][k];
}
function pickAny(k: any) { return ["x", 1, null, undefined, { o: 1 }, [2]][k]; }
function pickFx(k: number) { return [fx("a", 1), fx("b", 2), fx("c", 3)][fx("k", k)]; }
function pickMod(h: number) { const m = Math.floor(h) % 6; return [10, 20, 30, 40, 50, 60][m]; }
let s = 0;
for (let i = 0; i < 2000; i++) s += pickNum(i, i % 6) + pickMod(i * 1.5);
console.log(s);
const keys: any[] = [0, 1, 5, 6, 7, -1, 1.5, -0, NaN, Infinity, "1", "01", "length", "x", "constructor", Symbol.iterator, { toString() { log.push("ts"); return "2"; } }, true, null, undefined];
for (const k of keys) {
  const r = pickNum(3, k), q = pickAny(k);
  console.log(String(k?.toString?.() ?? k), typeof r === "function" ? "fn" : r, typeof q === "function" ? "fn" : JSON.stringify(q));
}
console.log(pickFx(1), pickFx(9), log.join(","));
// prototype keys and getters: the array a getter sees has the literal's elements
Object.defineProperty(Array.prototype, "7", { get() { return "proto7:" + this.length + ":" + this[0]; }, configurable: true });
(Array.prototype as any)["1.5"] = "half";
Object.defineProperty(Object.prototype, "-1", { get() { return "neg:" + Array.isArray(this); }, configurable: true });
for (const k of [7, 1.5, -1, 2, 8]) console.log(k, pickNum(4, k), JSON.stringify(pickAny(k)));
delete (Array.prototype as any)[7];
delete (Array.prototype as any)["1.5"];
delete (Object.prototype as any)["-1"];
for (const k of [7, 1.5, -1]) console.log(k, pickNum(4, k));
// a throwing key conversion inside try
try { pickAny({ toString() { throw new Error("key"); } }); } catch (e) { console.log("caught", (e as Error).message); }
// the literal used twice keeps its array
function twice(k: number) { const a = [k, k + 1, k + 2]; return a[k % 3] + a.length; }
console.log(twice(4), twice(5));
