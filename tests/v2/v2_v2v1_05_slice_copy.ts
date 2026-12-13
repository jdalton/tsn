// w-v2v1 (mitt's emit: `handlers.slice().map(h => h(evt))`): an array's slice and an array spread copy the element words at
// once (rt/tsn2_arr.h tsn2_arr_slice_new, tsn2_syn.h tsn2_append_spread), with the non-number mark and the card barrier
// of the run once. Numbers only, objects, functions, holes, strings, ranges, a spread into a non-empty array, and copies kept
// across many collections (the objects only the copies hold stay alive and unchanged).
const nums = [1, 2.5, -3, 4, 5, 6, 7, 8];
console.log(nums.slice().join(","), nums.slice(2, 5).join(","), nums.slice(-3).join(","), nums.slice(5, 2).length);

const holey = [1, , 3, , 5];
const hs = holey.slice();
console.log(hs.length, 1 in hs, 3 in hs, hs.join("|"), hs.slice(1, 4).length, Object.keys(hs.slice(1)).join(","));

const fns: Array<(n: number) => number> = [];
for (let i = 0; i < 40; i++) fns.push((n) => n * i);
let total = 0;
for (let r = 0; r < 200; r++) {
  const copy = fns.slice();
  for (const f of copy) total += f(r);
}
console.log(total);

// copies kept while the program allocates: what only a copy holds must survive
const kept: Array<Array<{ k: number; s: string }>> = [];
for (let r = 0; r < 300; r++) {
  const fresh = [];
  for (let i = 0; i < 20; i++) fresh.push({ k: r * 100 + i, s: "v" + (r * 100 + i) });
  kept.push(fresh.slice(r % 5));
  if (r % 3 === 0) kept.push([...fresh]);
  const junk = [];
  for (let i = 0; i < 200; i++) junk.push({ a: i, b: [i, i + 1] });
}
let sum = 0;
let bad = 0;
for (const c of kept) for (const o of c) { sum += o.k; if (o.s !== "v" + o.k) bad++; }
console.log(kept.length, sum, bad);

// spread into an array that already has elements, numbers and objects mixed
const base: unknown[] = [0, "x"];
const mixed: unknown[] = [1, { z: 1 }, "s", null, undefined, 2];
const sp = [...base, ...mixed, ...nums.slice(0, 2)];
console.log(sp.length, JSON.stringify(sp));
const allNums = [...nums, ...nums];
console.log(allNums.length, allNums.reduce((a, b) => a + b, 0));
// a copy is independent of its source
const src = [{ v: 1 }, { v: 2 }];
const cp = src.slice();
src[0] = { v: 9 };
src.push({ v: 3 });
console.log(cp.length, cp[0].v, src[0].v);
