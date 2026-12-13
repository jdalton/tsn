// ArrayBuffer itself: length, slice (copy), and its relationship to views.
const ab = new ArrayBuffer(8);
console.log(ab.byteLength, typeof ab, ab instanceof ArrayBuffer, String(ab));
const view = new Uint8Array(ab);
for (let i = 0; i < 8; i++) view[i] = i + 1;
const copy = ab.slice(2, 6);
const cv = new Uint8Array(copy);
cv[0] = 99;
console.log(copy.byteLength, cv.join(","), view.join(","), copy === ab);
console.log(ab.slice().byteLength, ab.slice(3).byteLength, ab.slice(-3).byteLength, ab.slice(-3, -1).byteLength, ab.slice(6, 2).byteLength, ab.slice(0, 100).byteLength, ab.slice(1.9, 3.1).byteLength, ab.slice(NaN).byteLength);
console.log(new Uint8Array(ab.slice(-3, -1)).join(","));
// A view's buffer is the original object.
const a = new Uint16Array(ab, 2, 2);
console.log(a.buffer === ab, a.buffer.byteLength, a.byteOffset, a.byteLength, view.buffer === a.buffer);
// A newly created typed array has its own buffer.
const own = new Float64Array(3);
console.log(own.buffer.byteLength, own.buffer instanceof ArrayBuffer, own.buffer === own.buffer, new Uint8Array(own.buffer).length);
// A slice'd typed array's buffer is only that segment; a subarray's is still the whole buffer.
const big = new Uint8Array(100);
console.log(big.slice(10, 20).buffer.byteLength, big.subarray(10, 20).buffer.byteLength, big.slice(10, 20).byteOffset, big.subarray(10, 20).byteOffset);
// Passing data between functions using a buffer.
function fillPattern(target: ArrayBuffer): void {
  const u = new Uint32Array(target);
  for (let i = 0; i < u.length; i++) u[i] = 0x01010101 * (i + 1);
}
function sumBytes(source: ArrayBuffer): number {
  let s = 0;
  for (const b of new Uint8Array(source)) s += b;
  return s;
}
const shared = new ArrayBuffer(16);
fillPattern(shared);
console.log(sumBytes(shared), sumBytes(shared.slice(4, 8)), sumBytes(new ArrayBuffer(3)));
// Conversion of the length argument.
console.log(new ArrayBuffer(0).byteLength, new ArrayBuffer(2.9).byteLength, new ArrayBuffer(NaN).byteLength);
const bufs: ArrayBuffer[] = [new ArrayBuffer(1), new ArrayBuffer(2)];
console.log(bufs.map((b) => b.byteLength).join(","), bufs.indexOf(bufs[1]));
