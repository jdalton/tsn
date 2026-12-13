export {};
// tsn-env: TSN2_GC_VERIFY=1
// Integer keys outside an array's indices are named properties ("-1", "-4096", "4294967296"): the runtime remembers the
// interned key of a small signed integer (rt/tsn2_obj.h tsn2_skey), and the general number-to-key path is unchanged outside
// its range. Every read and write here must match Node 24 exactly — an array's length and holes, a plain object's key
// order, delete, and integer keys far outside the range — with the heap verified after every collection.
function show(v: unknown): string {
  return JSON.stringify(v === undefined ? "undefined" : v);
}

const arr: number[] = [10, 20, 30];
console.log("array:", show(arr[-1]), show(arr[-4096]), show(arr[-4097]), show(arr[4095]), show(arr[3]), show(arr[-0.5]),
  show(arr[1.5]), show(arr["-1"]), "in:", -1 in arr, 0 in arr, "length:", arr.length);
arr[-1] = 111;
arr[-4096] = 4096 as never;
arr[-4097] = 4097 as never;
arr[4294967296] = 4294967296 as never;
arr[2 ** 40] = "big" as never;
console.log("array set:", show(arr[-1]), show(arr[-4096]), show(arr[-4097]), show(arr[4294967296]), show(arr[2 ** 40]),
  "length:", arr.length, "keys:", JSON.stringify(Object.keys(arr)));
delete arr[-1];
console.log("array delete:", show(arr[-1]), -1 in arr, "length:", arr.length, "keys:", JSON.stringify(Object.keys(arr)));

const obj: Record<string, unknown> = {};
obj[-5] = "m5";
obj[-4096] = "m4096";
obj[-4097] = "m4097";
obj[4095] = "p4095";
obj[0] = "zero";
obj[1.5] = "frac";
obj[1e21] = "huge";
obj[-0] = "negzero";
obj["-1"] = "str";
console.log("object:", show(obj[-5]), show(obj[-4096]), show(obj[-4097]), show(obj[4095]), show(obj[0]), show(obj[1.5]),
  show(obj[1e21]), show(obj[-0]), show(obj["-1"]), show(obj[-6]), "in:", -5 in obj, -6 in obj);
console.log("object keys:", JSON.stringify(Object.keys(obj)));
console.log("object entries:", JSON.stringify(Object.entries(obj)));
console.log("own names:", JSON.stringify(Object.getOwnPropertyNames(obj)));
delete obj[-4096];
console.log("after delete:", show(obj[-4096]), Object.keys(obj).length, JSON.stringify(Object.keys(obj)));

// holds and grows under GC pressure: the same key read again and again returns the same property
let sum = 0;
const table: Record<string, number> = {};
for (let i = 1; i <= 4096; i++) { table[-i] = i * 2; }
for (let round = 0; round < 3; round++) {
  for (let i = 1; i <= 4096; i++) sum += table[-i];
  for (let i = 1; i <= 4096; i++) sum -= i * 2;
  const garbage: unknown[] = [];
  for (let i = 0; i < 2000; i++) garbage.push({ i, s: "x" + i, a: [-1 - i] });
}
console.log("table:", sum, Object.keys(table).length, show(table[-1]), show(table[-4096]), show(table[-4097]));

// an array indexed by negative diagonals (what a diff's Myers loop does): the values stay where they were put
const d: number[] = [];
for (let k = -64; k <= 64; k++) d[k] = k * 10;
const read: number[] = [];
for (let k = -64; k <= 64; k++) read.push(d[k]);
console.log("diagonals:", JSON.stringify(read), d.length, Object.keys(d).length);
