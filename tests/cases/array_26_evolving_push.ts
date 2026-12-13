// An evolving array: const xs = [], then only push, read as Uint8Array[] (@noble/curves FROST's Cbytes).
function concat(...arrs: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(arrs.reduce((s, a) => s + a.length, 0));
  let p = 0;
  for (const a of arrs) { out.set(a, p); p += a.length; }
  return out;
}
const parts = [];
for (let i = 1; i <= 3; i++) parts.push(new Uint8Array([i, i * 2]), new Uint8Array([9]));
console.log(Array.from(concat(...parts)).join(','), parts.length);
const nums = [];
nums.push(1.5);
nums.push(2);
console.log(nums.map((x) => x * 2).join(' '));
