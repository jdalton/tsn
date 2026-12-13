// Put into unknown: typeof is "object"; instanceof and ArrayBuffer.isView can distinguish.
function kind(x: unknown): string {
  if (x instanceof Uint8Array) return "Uint8Array(" + x.length + ")";
  if (x instanceof Uint8ClampedArray) return "Uint8ClampedArray(" + x.length + ")";
  if (x instanceof Int16Array) return "Int16Array(" + x.length + ")";
  if (x instanceof Float64Array) return "Float64Array(" + x.length + ")";
  if (x instanceof ArrayBuffer) return "ArrayBuffer(" + x.byteLength + ")";
  if (x instanceof DataView) return "DataView(" + x.byteLength + ")";
  if (ArrayBuffer.isView(x)) return "some view";
  if (Array.isArray(x)) return "array";
  if (x instanceof Error) return "error";
  return typeof x;
}
const buf = new ArrayBuffer(16);
const things: unknown[] = [new Uint8Array(3), new Uint8ClampedArray(2), new Int16Array(buf), new Float64Array(1), buf, new DataView(buf, 4), new Uint32Array(1), new Float32Array(2), [1, 2], "text", 42, null, undefined, new Error("x"), true];
for (const t of things) console.log(kind(t), typeof t);
console.log(ArrayBuffer.isView(new Uint8Array(1)), ArrayBuffer.isView(new DataView(buf)), ArrayBuffer.isView(buf), ArrayBuffer.isView([1]), ArrayBuffer.isView("s"), ArrayBuffer.isView(null), ArrayBuffer.isView(undefined), ArrayBuffer.isView(5));
// Already known from the static type.
const u8 = new Uint8Array(1);
const f = new Float32Array(1);
console.log(u8 instanceof Uint8Array, f instanceof Float32Array, buf instanceof ArrayBuffer);
// String or bytes.
function byteLength(x: string | Uint8Array): number {
  if (typeof x === "string") return new TextEncoder().encode(x).length;
  return x.length;
}
console.log(byteLength("héllo"), byteLength(new Uint8Array(9)));
function toBytes(x: string | Uint8Array | ArrayBuffer | number[]): Uint8Array {
  if (typeof x === "string") return new TextEncoder().encode(x);
  if (x instanceof Uint8Array) return x;
  if (x instanceof ArrayBuffer) return new Uint8Array(x);
  return new Uint8Array(x);
}
console.log(toBytes("ab").join(","), toBytes(new Uint8Array([7])).join(","), toBytes(new ArrayBuffer(2)).join(","), toBytes([1, 2, 3]).join(","));
// After retrieving from unknown it is still the same object.
const boxed: unknown = u8;
if (boxed instanceof Uint8Array) {
  boxed[0] = 77;
  console.log(u8[0], boxed === u8, boxed.buffer === u8.buffer);
}
// Equality comparison by identity.
const same: unknown = u8;
console.log(same === boxed, same === f, (same as Uint8Array).length);
// Converted to a string.
console.log(String(boxed), String(new Float64Array([1.5, 2])), String(buf), String(new DataView(buf)));
