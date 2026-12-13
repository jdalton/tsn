// A value that is "one of several" (Uint8Array | number[], one of several typed arrays): shared properties and subscripts can be used directly
type Bytes = Uint8Array | number[];
function total(x: Bytes): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i];
  return s;
}
function first(x: Bytes): number | undefined {
  return x.length > 0 ? x[0] : undefined;
}
console.log(total([1, 2, 3]), total(new Uint8Array([4, 5, 6])), total([]), total(new Uint8Array(0)));
console.log(first([9]), first(new Uint8Array([8])), first([]), first(new Uint8Array(0)));
function describe(x: Bytes): string {
  if (Array.isArray(x)) return "array of " + x.length;
  return "bytes of " + x.length + " at " + x.byteOffset;
}
console.log(describe([1, 2]), describe(new Uint8Array(4).subarray(1)));
type AnyView = Uint8Array | Uint16Array | Float32Array | DataView;
function info(v: AnyView): string {
  return v.byteLength + "/" + v.byteOffset + "/" + v.buffer.byteLength;
}
const buf = new ArrayBuffer(16);
console.log(info(new Uint8Array(buf, 2, 4)), info(new Uint16Array(buf, 4)), info(new Float32Array(buf, 8, 1)), info(new DataView(buf, 3)));
type Numeric = Uint8Array | Float64Array | Int32Array;
function sumAll(xs: Numeric): number {
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return s;
}
function widthOf(xs: Numeric): number {
  return xs.BYTES_PER_ELEMENT * xs.length;
}
console.log(sumAll(new Uint8Array([250, 10])), sumAll(new Float64Array([0.5, 0.25])), sumAll(new Int32Array([-5, 3])), widthOf(new Uint8Array(3)), widthOf(new Float64Array(3)), widthOf(new Int32Array(0)));
// String or bytes: length means different things, separate them first
function size(x: string | Uint8Array): number {
  return typeof x === "string" ? x.length : x.byteLength;
}
console.log(size("héllo"), size(new TextEncoder().encode("héllo")));
// Buffer or view
function byteSize(x: ArrayBuffer | Uint8Array): number {
  return x.byteLength;
}
console.log(byteSize(new ArrayBuffer(7)), byteSize(new Uint8Array(3)));
function asBytes(x: ArrayBuffer | Uint8Array | DataView): Uint8Array {
  if (x instanceof ArrayBuffer) return new Uint8Array(x);
  if (x instanceof DataView) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
  return x;
}
const src = new Uint8Array([1, 2, 3, 4]);
console.log(asBytes(src.buffer).join(","), asBytes(new DataView(src.buffer, 1, 2)).join(","), asBytes(src) === src);
// Several kinds of things put into an array
const parts: (string | Uint8Array | number)[] = ["ab", new Uint8Array([1, 2, 3]), 7];
let bytes = 0;
for (const p of parts) {
  if (typeof p === "string") bytes += p.length;
  else if (typeof p === "number") bytes += 1;
  else bytes += p.length;
}
console.log(bytes, parts.length, typeof parts[1], parts[1] instanceof Uint8Array);
