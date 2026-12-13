// set: copy in from an array or another typed array; overlapping source and target must also be correct.
const dst = new Uint8Array(8);
dst.set([1, 2, 3]);
dst.set([9, 8], 5);
console.log(dst.join(","));
dst.set(new Uint8Array([7, 7, 7]), 2);
console.log(dst.join(","));
// Between different kinds: convert by value.
dst.set(new Float32Array([1.9, 300, -1]), 0);
console.log(dst.join(","));
const wide = new Uint16Array(4);
wide.set(new Uint8Array([1, 2]), 1);
wide.set([65536 + 5], 3);
console.log(wide.join(","));
// Moving forward within the same buffer (overlap).
const ring = new Uint8Array([1, 2, 3, 4, 5, 6]);
ring.set(ring.subarray(0, 4), 2);
console.log(ring.join(","));
const ring2 = new Uint8Array([1, 2, 3, 4, 5, 6]);
ring2.set(ring2.subarray(2), 0);
console.log(ring2.join(","));
// Same buffer, different element widths.
const raw = new ArrayBuffer(8);
const b8 = new Uint8Array(raw);
const b16 = new Uint16Array(raw);
b8.set([1, 2, 3, 4, 5, 6, 7, 8]);
b16.set(b8.subarray(0, 4));
console.log(b8.join(","));
// Empty source.
dst.set([]);
dst.set(new Uint8Array(0), 8);
console.log(dst.join(","));
// Concatenating several segments.
function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}
console.log(concat(new Uint8Array([1, 2]), new Uint8Array([3])).join(","), concat(new Uint8Array(0), new Uint8Array(0)).length);
// A copy-constructed result is independent.
const copy = new Uint8Array(ring);
copy[0] = 0;
console.log(ring[0], copy[0], copy.buffer === ring.buffer);
