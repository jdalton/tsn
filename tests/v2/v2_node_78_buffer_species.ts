// Buffer[Symbol.species]: Node's FastBuffer (ws makes its messages with it).
const FastBuffer = (Buffer as any)[Symbol.species];
console.log(typeof FastBuffer, FastBuffer.name, FastBuffer === Buffer, FastBuffer.prototype === Buffer.prototype);
const src = Buffer.from("hello world");
const v = new FastBuffer(src.buffer, src.byteOffset + 6, 5);
console.log(v.toString(), v.length, Buffer.isBuffer(v), v instanceof FastBuffer, v instanceof Buffer, v);
v[0] = 87;
console.log(src.toString(), new FastBuffer(3), new FastBuffer([1, 2]));
try {
  FastBuffer(3);
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
const d = Object.getOwnPropertyDescriptor(Buffer, Symbol.species)!;
console.log(d.enumerable, d.configurable, typeof d.get, d.set);
