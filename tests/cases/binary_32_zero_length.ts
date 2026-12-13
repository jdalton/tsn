// Various zero-length cases.
const e = new Uint8Array(0);
console.log(e.length, e.byteLength, e.byteOffset, e.buffer.byteLength, e[0], e.at(0), e.at(-1));
console.log(e.join("x") === "", e.indexOf(0), e.includes(0), e.lastIndexOf(0), String(e) === "", `${e}` === "");
console.log(e.slice().length, e.subarray().length, e.subarray(1, 5).length, e.slice(-1).length, e.fill(1).length, e.reverse().length, e.sort().length, e.copyWithin(0, 1).length);
console.log(e.map((x) => x).length, e.filter(() => true).length, e.reduce((a, b) => a + b, 7), e.some(() => true), e.every(() => false), e.find(() => true), e.findIndex(() => true));
e.forEach(() => console.log("never"));
for (const x of e) console.log("never", x);
e.set([]);
e.set(new Uint8Array(0));
e[0] = 1;
console.log(e.length, [...e].length, Array.from(e).length);
// Empty source.
console.log(new Uint8Array([]).length, new Uint8Array(new Uint8Array(0)).length, new Uint8Array(new ArrayBuffer(0)).length, Uint8Array.from([]).length, new Float64Array(0).length);
// A view over an empty buffer.
const ab = new ArrayBuffer(0);
console.log(ab.byteLength, ab.slice().byteLength, ab.slice(0, 10).byteLength, new DataView(ab).byteLength, new Uint32Array(ab).length, new Uint8Array(ab, 0, 0).length);
// An empty view at the end of a buffer.
const eight = new ArrayBuffer(8);
const tail = new Uint8Array(eight, 8);
const tail32 = new Uint32Array(eight, 8, 0);
console.log(tail.length, tail.byteOffset, tail32.length, tail32.byteOffset, new DataView(eight, 8).byteLength);
try {
  new DataView(ab).getUint8(0);
} catch (err) {
  console.log((err as Error).message);
}
// Encode/decode an empty string.
const enc = new TextEncoder();
const dec = new TextDecoder();
console.log(enc.encode("").length, dec.decode(e) === "", dec.decode(ab) === "", dec.decode(new Uint8Array(4).subarray(2, 2)) === "");
// Concatenation and comparison of empty arrays.
function equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
console.log(equal(e, new Uint8Array(0)), equal(e, new Uint8Array(1)), e === e.subarray(), e.buffer === e.subarray().buffer);
