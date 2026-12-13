// results not used (src/emit_c.rs unused_variant): splice and map as statements must behave as when the result is read
const a = [1, 2, 3, 4, 5, 6];
a.splice(1, 2);
console.log(a.join(","));
a.splice(0, 1, 9, 8, 7);
console.log(a.join(","));
const r = a.splice(2, 2);
console.log(r.join(","), a.join(","));
a.splice(1);
console.log(a.join(","), a.length);
const o: unknown[] = [{ k: 1 }, "s", null];
o.splice(1, 1);
console.log(JSON.stringify(o));

// a species constructor still runs (and sees the removed count)
class Sub<T> extends Array<T> {
  static get [Symbol.species](): ArrayConstructor { console.log("species read"); return Sub as any; }
}
const s = new Sub<number>();
s.push(1, 2, 3);
s.splice(0, 1);
console.log(s.length, s[0]);

// map as a statement: the callback's calls, in order, with (value, index, array); holes skipped
const seen: string[] = [];
const m = [10, 20, , 40];
m.map((v, i, arr) => { seen.push(`${v}@${i}/${arr.length}`); return (v as number) * 2; });
console.log(seen.join(" "));
// the callback changes the array: the length read once, removed elements skipped
const g = [1, 2, 3, 4];
g.map((v, i) => { if (i === 0) g.pop(); console.log("g", v, i); });
// not callable: the same TypeError
try { (m as any).map(undefined); } catch (e) { console.log((e as Error).constructor.name); }
// a subclass's species is still asked
const sm = new Sub<number>();
sm.push(5, 6);
sm.map((v) => v + 1);
// Array.prototype.constructor as an accessor: map reads it, so it still runs
let reads = 0;
const desc = Object.getOwnPropertyDescriptor(Array.prototype, "constructor")!;
Object.defineProperty(Array.prototype, "constructor", { get() { reads++; return Array; }, configurable: true });
[1, 2].map((x) => x);
Object.defineProperty(Array.prototype, "constructor", desc);
console.log("ctor reads", reads);
// a replaced Array.prototype.map is called as it is
const orig = Array.prototype.map;
(Array.prototype as any).map = function (this: unknown[]) { console.log("own map", this.length); return []; };
[1, 2, 3].map((x) => x);
(Array.prototype as any).map = orig;
// a non-array receiver with a map method
const obj = { map(f: (x: number) => void) { console.log("obj map"); f(1); return 7; } };
obj.map((x) => console.log("cb", x));

// Object.keys(x).length: the count without the array (src/lir_opt.rs keys_len)
function nkeys(x: any): number { return Object.keys(x).length; }
const sym = Symbol("s");
const ko: any = { a: 1, b: 2, [sym]: 3 };
Object.defineProperty(ko, "hidden", { value: 4, enumerable: false });
Object.defineProperty(ko, "acc", { get() { console.log("getter ran"); return 5; }, enumerable: true });
console.log(nkeys(ko), nkeys({}), nkeys([1, 2, 3]), nkeys("abc"), nkeys({ 2: "x", 1: "y", z: 0 }));
class K { p = 1; q = 2; #r = 3; get r() { return this.#r; } }
console.log(nkeys(new K()), nkeys(new Map([[1, 2]])), nkeys(new Uint8Array(4)));
const px = new Proxy({ u: 1, v: 2 }, { ownKeys(t) { console.log("ownKeys trap"); return Reflect.ownKeys(t); } });
console.log(nkeys(px));
try { nkeys(null); } catch (e) { console.log((e as Error).constructor.name); }
let grow: any = { a: 1 };
for (let i = 0; i < 3; i++) { grow["k" + i] = i; console.log(Object.keys(grow).length); }
delete grow.a;
console.log(Object.keys(grow).length, nkeys(5), nkeys(true));
