// for (const k in src) dst[k] = src[k]: the shallow-copy idiom (compiled to one table copy, see src/codegen/forincopy.rs).
// Checks key order (array-index keys first), overwrite of existing keys, dst === src, deleted keys, undefined values, generic sources.
function inherit<T>(original: T, ...objects: Record<string, any>[]): T {
  const result: Record<string, any> = Object.create(null);
  for (const key in original) {
    result[key] = original[key];
  }
  objects.forEach(function (obj) {
    for (const key in obj) result[key] = obj[key];
  });
  return result as T;
}
const base: Record<string, any> = { b: 1, a: "x", 10: "ten", 2: "two", u: undefined, n: null };
delete base["a"];
base["a"] = "again";
const c = inherit(base, { parent: "p", b: 2 }, { z: [1, 2] });
console.log(Object.keys(c).join(","), JSON.stringify(c));
for (const k in c) console.log(k, typeof c[k], String(c[k]));

const nums: Record<string, number> = { x: 1, y: 2 };
const into: Record<string, number> = { y: 20, w: 9 };
for (const k in nums) into[k] = nums[k];
console.log(JSON.stringify(into), Object.keys(into).join(","));
for (const k in into) into[k] = into[k];
console.log(JSON.stringify(into));

const big: Record<string, number> = {};
for (let i = 0; i < 100; i++) big["k" + i] = i;
const copy: Record<string, number> = {};
for (const k in big) { copy[k] = big[k]; }
let s = 0;
for (const k in copy) s += copy[k];
console.log(Object.keys(copy).length, s, Object.keys(copy).slice(0, 3).join(","), Object.keys(copy).slice(-2).join(","));
copy["k5"] = -1; delete copy["k6"];
console.log(big["k5"], big["k6"], copy["k5"], copy["k6"], "k6" in copy);

function extend(dst: Record<string, any>, src: any): Record<string, any> {
  for (const key in src) dst[key] = src[key];
  return dst;
}
console.log(JSON.stringify(extend({ q: 1 }, { r: 2, q: 3 })), JSON.stringify(extend({}, 5)), JSON.stringify(extend({ a: 1 }, null)));
