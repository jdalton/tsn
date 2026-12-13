// A built-in accessor captured at module top level (openai 7.59.0 internal/uploads.ts): the getter of ArrayBuffer.prototype.byteLength,
// later called on arbitrary values; a non-ArrayBuffer receiver throws TypeError.
const arrayBufferByteLengthGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength')?.get;
const plainGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength')!.get!;

function isArrayBuffer(value: unknown): value is ArrayBuffer {
  try {
    return arrayBufferByteLengthGetter?.call(value) !== undefined;
  } catch {
    return false;
  }
}

const vals: unknown[] = [new ArrayBuffer(8), new Uint8Array(4), 'x', 3, null, undefined, {}, [1]];
for (const v of vals) console.log(isArrayBuffer(v));
const ab = new ArrayBuffer(5);
console.log(plainGetter.call(ab));
console.log(arrayBufferByteLengthGetter?.call(new Uint8Array(3).buffer));
try {
  plainGetter.call('nope');
  console.log('no throw');
} catch (e) {
  console.log(e instanceof TypeError);
}
