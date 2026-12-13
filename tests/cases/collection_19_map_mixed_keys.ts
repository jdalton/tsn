// Test number | string and unknown as Map/Set keys: the number 7 and the string "7" are two different keys.
const mixed = new Map<number | string, number>();
mixed.set(7, 1); mixed.set("7", 2); mixed.set(8, 3); mixed.set("8", 4); mixed.set(7, 10); mixed.set(-0, 5); mixed.set(NaN, 6);
console.log(mixed.size, mixed.get(7), mixed.get("7"), mixed.get(0), mixed.get(NaN), mixed.get("x"), mixed.has("8"), mixed.has(9));
mixed.delete("7"); mixed.delete(8);
let t = 0; for (const v of mixed.values()) t += v; mixed.forEach((v) => { t += v; });
console.log(mixed.size, t);
const anyKey = new Map<unknown, string>();
anyKey.set(1, "num"); anyKey.set("1", "str"); anyKey.set(true, "bool"); anyKey.set(null, "null"); anyKey.set(undefined, "undef");
console.log(anyKey.size, anyKey.get(1), anyKey.get("1"), anyKey.get(true), anyKey.get(false), anyKey.get(null), anyKey.get(undefined));
for (const [k, v] of anyKey) console.log(String(k), typeof k, v);
const ms = new Set<string | number>([1, "1", 1, "a"]);
console.log(ms.size, ms.has(1), ms.has("1"), ms.has("b"));
