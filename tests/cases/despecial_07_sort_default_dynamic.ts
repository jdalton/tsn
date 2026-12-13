// xs.sort() without a comparator on an array of dynamic values (typebox 1.3.27 sorts schema keys of unknown type): ToString order,
// undefineds last, holes after them.
const mixed: unknown[] = [10, "9", 1, true, null, undefined, "a", [2, 1], 100, false, "B", 0.5, -1];
console.log(JSON.stringify(mixed.slice().sort()));
const keys: unknown[] = ["b", "a", "10", "9", "Z"];
console.log(keys.sort().join(","));
const anyArr: any[] = [3, "20", 1, undefined, "1"];
anyArr.sort();
console.log(anyArr.length, String(anyArr[3]), String(anyArr[4]), anyArr.slice(0, 3).join("|"));
