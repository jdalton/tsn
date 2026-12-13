// The parameter is ArrayLike<number> | Uint8Array | ArrayBufferView | ArrayBufferLike (@msgpack/msgpack's ensureUint8Array): ArrayLike / ArrayBufferView do not enter the field union group and are treated as dynamic values; new / from branch by the runtime kind.
function isArrayBufferLike(buffer: unknown): buffer is ArrayBufferLike {
  return (
    buffer instanceof ArrayBuffer || (typeof SharedArrayBuffer !== "undefined" && buffer instanceof SharedArrayBuffer)
  );
}
export function ensureUint8Array(
  buffer: ArrayLike<number> | Uint8Array<ArrayBufferLike> | ArrayBufferView | ArrayBufferLike,
): Uint8Array<ArrayBufferLike> {
  if (buffer instanceof Uint8Array) {
    return buffer;
  } else if (ArrayBuffer.isView(buffer)) {
    return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  } else if (isArrayBufferLike(buffer)) {
    return new Uint8Array(buffer);
  } else {
    return Uint8Array.from(buffer);
  }
}
console.log(ensureUint8Array([1, 2, 3]).join());
console.log(ensureUint8Array(new Uint8Array([4, 5])).join());
console.log(ensureUint8Array(new Uint16Array([0x0102])).join());
const ab = new ArrayBuffer(3); new Uint8Array(ab)[1] = 9;
console.log(ensureUint8Array(ab).join());
console.log(ensureUint8Array(Buffer.from([6, 7])).join());
