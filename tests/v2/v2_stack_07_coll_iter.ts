// for (x of m.keys() / values() / entries()) with the Map / Set Iterator in the frame (src/lir_iter.rs IterHereKV):
// built-in receivers, live iteration (adds / deletes during the loop), break, destructuring, and the cases that must call
// the method: subclasses, own methods, a replaced prototype method, arrays, non-collections
function sumKeys(m: Map<number, string>): number { let s = 0; for (const k of m.keys()) s += k; return s; }
function joinVals(m: Map<number, string>): string { let s = ""; for (const v of m.values()) s += v; return s; }
function ents(m: Map<number, string>): string { let s = ""; for (const [k, v] of m.entries()) s += k + "=" + v + ";"; return s; }
function setVals(s: Set<string>): string { let r = ""; for (const v of s.values()) r += v; for (const v of s.keys()) r += v.toUpperCase(); for (const [a, b] of s.entries()) r += a + b; return r; }
function live(m: Map<number, number>): number[] { const seen: number[] = []; for (const k of m.keys()) { seen.push(k); if (k < 5) m.set(k + 10, 0); if (k === 1) m.delete(2); } return seen; }
function first2(m: Map<string, number>): string { const [a, b] = m.keys(); return a + "," + b; }
function brk(m: Map<number, number>): number { let n = 0; for (const v of m.values()) { if (v > 2) break; n += v; } return n; }
function anyKeys(x: any): string { let r = ""; for (const k of x.keys()) r += String(k); return r; }
class MyMap<K, V> extends Map<K, V> { keys(): MapIterator<K> { log.push("MyMap.keys"); return super.keys(); } }
const log: string[] = [];
const m = new Map<number, string>([[1, "a"], [2, "b"], [3, "c"]]);
let t = 0;
for (let i = 0; i < 2000; i++) { t += sumKeys(m) + joinVals(m).length + ents(m).length; const tmp = new Map<number, string>([[i, "x" + i]]); t += sumKeys(tmp); }
console.log(t, sumKeys(m), joinVals(m), ents(m));
console.log(setVals(new Set(["p", "q"])));
console.log(live(new Map([[1, 0], [2, 0], [3, 0]])).join(","));
console.log(first2(new Map([["x", 1], ["y", 2], ["z", 3]])), brk(new Map([[1, 1], [2, 2], [3, 3], [4, 1]])));
console.log(anyKeys([7, 8, 9]), anyKeys(new MyMap([[4, 4], [5, 5]])), log.join(","));
const own: any = new Map([[1, 1]]); own.keys = function () { log.push("own"); return [9][Symbol.iterator](); };
console.log(anyKeys(own), log.join(","));
const orig = Map.prototype.keys;
(Map.prototype as any).keys = function (this: Map<any, any>) { log.push("patched"); return orig.call(this); };
console.log(sumKeys(m), log.join(","));
(Map.prototype as any).keys = orig;
console.log(sumKeys(m), anyKeys({ keys() { return ["k1", "k2"][Symbol.iterator](); } }));
try { anyKeys(5); } catch (e) { console.log((e as Error).constructor.name); }
