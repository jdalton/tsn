// Array.prototype callback methods (written in TS, lib/js/array.ts): spec points that must match Node.
export {};
const names = ["map", "filter", "forEach", "reduce", "reduceRight", "find", "findIndex", "findLast", "findLastIndex", "some", "every", "flatMap"] as const;
const AP = Array.prototype as any;
// attributes, name, length, toString
for (const n of names) {
  const d = Object.getOwnPropertyDescriptor(Array.prototype, n)!;
  const f = AP[n];
  console.log(n, d.writable, d.enumerable, d.configurable, f.name, f.length, String(f), typeof f, Object.keys(f).length);
  const ln = Object.getOwnPropertyDescriptor(f, "length")!;
  console.log(" length attrs", ln.writable, ln.enumerable, ln.configurable);
}
console.log(Object.keys(Array.prototype).length, JSON.stringify(Object.keys([1, 2])));
for (const k in [7]) console.log("for-in key", k);

// holes are skipped, callback args, thisArg
const holes: number[] = [1, , 3] as number[];
const seen: string[] = [];
holes.forEach(function (this: any, v, i, a) { seen.push(`${v}@${i}:${a === holes}:${this && this.tag}`); }, { tag: "T" });
console.log(seen.join(" "));
console.log(JSON.stringify(holes.map((x) => x * 2)), 1 in holes.map((x) => x), holes.map((x) => x).length);
console.log(JSON.stringify(holes.filter(() => true)), holes.some((x) => x === undefined), holes.every((x) => x > 0));
console.log(holes.find((x) => x === undefined), holes.findIndex((x) => x === undefined), (holes as any).findLast((x: any) => x === undefined), (holes as any).findLastIndex((x: any) => x === undefined));
console.log(holes.reduce((a, b) => a + b), holes.reduceRight((a, b) => a + "," + b, "r"));
console.log(JSON.stringify(([1, [2, 3], [[4]]] as any[]).flatMap((x: any) => x)), JSON.stringify([1, 2].flatMap((x, i) => [x, i])));
// arrows ignore thisArg; strict this is not boxed
[1].forEach(function (this: any) { console.log("this", typeof this, this); }, 5);
[1].forEach(function (this: any) { console.log("this undef", this); });
// length read once, elements appended during iteration not visited, deleted ones skipped
const grow = [1, 2, 3];
console.log(grow.map((x, i, a) => { a.push(x * 10); return x; }).length, grow.length);
const del = [1, 2, 3, 4];
const vis: number[] = [];
del.forEach((x, i, a) => { vis.push(x); if (i === 0) delete a[2]; });
console.log(vis.join(","));
// reduce: initial value present even when undefined, empty array errors
console.log(([] as any[]).reduce((a: any, b: any) => a + b, undefined), [5].reduce((a, b) => a + b), [1, 2, 3].reduce((acc: number[], x) => { acc.push(x); return acc; }, []).length);
try { ([] as any[]).reduce((a: any, b: any) => a + b); } catch (e: any) { console.log(e.constructor.name, e.message); }
try { ([] as number[]).reduceRight((a, b) => a + b); } catch (e: any) { console.log(e.constructor.name, e.message); }
// non-callable callbacks
for (const n of names) {
  for (const cb of [undefined, null, true, 1, -0, NaN, 10n, "s", "a b", Symbol("q"), {}, [], new Date(0)]) {
    try { AP[n].call([1], cb); console.log(n, "no error"); } catch (e: any) { console.log(n, e.constructor.name, e.message); }
  }
}
// null / undefined this
try { AP.map.call(null, (x: any) => x); } catch (e: any) { console.log(e.constructor.name, e.message); }
try { AP.forEach.call(undefined, (x: any) => x); } catch (e: any) { console.log(e.constructor.name, e.message); }
// array-likes and .call on non-arrays
const like = { length: 3, 0: "a", 2: "c", 5: "x" };
console.log(JSON.stringify(AP.map.call(like, (x: any) => x + "!")), Array.isArray(AP.map.call(like, (x: any) => x)));
console.log(JSON.stringify(AP.filter.call(like, () => true)), AP.some.call(like, (x: any) => x === "c"), AP.findIndex.call(like, (x: any) => x === "c"));
console.log(AP.reduce.call({ length: "2", 0: 1, 1: 2 }, (a: number, b: number) => a + b), AP.every.call({ length: -1 }, () => false));
const getterLen = { get length() { console.log("length read"); return 2; }, 0: 1, 1: 2 };
console.log(AP.map.call(getterLen, (x: number) => x).length);
// species: subclasses, Symbol.species, constructor
class MyArr<T> extends Array<T> {}
const m = new MyArr<number>();
m.push(1, 2, 3);
const mm = m.map((x) => x * 2);
console.log(mm instanceof MyArr, mm.constructor.name, JSON.stringify(mm), m.filter((x) => x > 1) instanceof MyArr, m.flatMap((x) => [x]) instanceof MyArr, m.forEach((x) => x) === undefined);
class Logged<T> extends Array<T> { constructor(...a: any[]) { console.log("ctor", JSON.stringify(a)); super(...a); } }
const lg = new Logged<number>();
lg.push(5, 6);
console.log(JSON.stringify(lg.map((x) => { console.log("cb", x); return x + 1; })));
class Plain<T> extends Array<T> { static get [Symbol.species]() { return Array; } }
const p = new Plain<number>();
p.push(1, 2);
console.log(p.map((x) => x) instanceof Plain, p.map((x) => x) instanceof Array);
class Box { length: number; tag = "box"; constructor(n: number) { this.length = n; } }
const sp: any = [1, 2, 3];
sp.constructor = { [Symbol.species]: Box };
const r1 = sp.map((x: number) => x * 2), r2 = sp.filter((x: number) => x > 1), r3 = sp.flatMap((x: number) => [x, x]);
console.log(r1 instanceof Box, r1.length, r1[0], r1[2], r2 instanceof Box, r2.length, r2[0], r2[1], r3 instanceof Box, r3.length, r3[5]);
const sp2: any = [1];
sp2.constructor = function Ctor() {};
console.log(Array.isArray(sp2.map((x: number) => x)));
const odd: any = [1, 2];
odd.constructor = { [Symbol.species]: null };
console.log(Array.isArray(odd.map((x: number) => x)), odd.map((x: number) => x).length);
const bad: any = [1];
bad.constructor = { [Symbol.species]: 42 };
try { bad.map((x: number) => x); } catch (e: any) { console.log(e.constructor.name, e.message); }
const prim: any = [1];
prim.constructor = 5;
try { prim.map((x: number) => x); } catch (e: any) { console.log(e.constructor.name, e.message); }
// exceptions from callbacks propagate, the method stops
let calls = 0;
try { [1, 2, 3].map((x) => { calls++; if (x === 2) throw new Error("cb " + x); return x; }); } catch (e: any) { console.log(e.message, calls); }
// replacing Array.prototype.map is seen by later calls (direct binding only while unmodified)
const xs = [1, 2, 3];
const before = xs.map((x) => x + 1);
const orig = Array.prototype.map;
(Array.prototype as any).map = function (this: any[]) { return "patched:" + this.length; };
console.log(JSON.stringify(before), xs.map((x) => x));
Array.prototype.map = orig;
console.log(JSON.stringify(xs.map((x) => x * 3)));
// own property shadowing the prototype method
const own: any = [1, 2];
own.filter = () => "own filter";
console.log(own.filter((x: number) => x > 1));
// a closure over a loop and nested callbacks
let total = 0;
const grid = [[1, 2], [3, 4]];
grid.forEach((row, r) => row.forEach((v, c) => { total += v * (r + 1) * (c + 1); }));
console.log(total, grid.map((row) => row.reduce((a, b) => a + b, 0)).join("|"));
console.log(([3, 1, 2] as any).findLast((x: number) => x < 3), ([3, 1, 2] as any).findLastIndex((x: number) => x > 5), ([] as any[]).some(() => true), ([] as any[]).every(() => false));
// inspect shows them like any built-in
console.log(AP.map, [].filter, { f: AP.reduce }, AP.map === [].map, Array.prototype.hasOwnProperty("flatMap"));
