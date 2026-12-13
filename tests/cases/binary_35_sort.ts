// Typed array sort: without a comparator it sorts numerically (ordinary arrays sort by string).
const u = new Uint8Array([10, 9, 100, 1, 255, 0]);
console.log(u.sort().join(","), [10, 9, 100, 1].sort().join(","));
const i = new Int16Array([5, -3, 1000, -1000, 0]);
console.log(i.sort().join(","), i.sort() === i);
const f = new Float64Array([3.5, -0, 0, NaN, -Infinity, Infinity, 1e-9, -2.5]);
f.sort();
console.log(f.join(","), 1 / f[2], 1 / f[3]);
const g = new Float32Array([0.1, 0.01, 10, 1]);
console.log(g.sort().join(","));
console.log(new Uint32Array([4000000000, 5, 3000000000]).sort().join(","), new Uint8Array(0).sort().length, new Uint8Array([7]).sort().join(","));
// Sort only a segment.
const part = new Uint8Array([9, 8, 7, 6, 5, 4]);
part.subarray(1, 5).sort();
console.log(part.join(","));
// Median.
function median(values: Float64Array): number {
  const sorted = values.slice().sort();
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
const data = new Float64Array([5, 3, 9, 1, 7]);
console.log(median(data), median(new Float64Array([4, 1, 3, 2])), data.join(","));
// Binary search.
function bsearch(sorted: Uint32Array, target: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] === target) return mid;
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
const table = new Uint32Array(50);
for (let k = 0; k < table.length; k++) table[k] = (k * 7919) % 1000;
table.sort();
console.log(table.subarray(0, 8).join(","), bsearch(table, table[17]) >= 0, bsearch(table, 1001), table[0] <= table[49]);
// Dedupe (sort first).
function unique(values: Uint8Array): number[] {
  const s = values.slice().sort();
  const out: number[] = [];
  for (const v of s) if (out.length === 0 || out[out.length - 1] !== v) out.push(v);
  return out;
}
console.log(unique(new Uint8Array([3, 1, 3, 2, 1, 255, 2])).join(","));
// With a comparator: descending, or by other rules.
console.log(new Uint8Array([10, 9, 100, 1]).sort((p, q) => q - p).join(","), new Float64Array([1.5, -2, 0.25]).sort((p, q) => Math.abs(p) - Math.abs(q)).join(","));
const evenFirst = new Int16Array([5, 2, -3, 8, 1, -6]).sort((p, q) => (Math.abs(p) % 2) - (Math.abs(q) % 2) || p - q);
console.log(evenFirst.join(","), new Uint8Array([3, 1, 2]).sort(() => 0).join(","));
