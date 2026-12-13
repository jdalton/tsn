// Buffer.alloc / allocUnsafe / concat / byteLength / from(array, another Buffer, ArrayBuffer)
const z = Buffer.alloc(4);
console.log(z.length, z.join(","), z.buffer.byteLength, z.byteOffset, Buffer.isBuffer(z));
console.log(Buffer.alloc(3, 1).join(","), Buffer.alloc(3, 257).join(","), Buffer.alloc(3, -1).join(","), Buffer.alloc(3, 1.9).join(","), Buffer.alloc(5, "ab").toString(), Buffer.alloc(4, "é").join(","), Buffer.alloc(3, "").join(","), Buffer.alloc(4, "ff00", "hex").join(","));
console.log(Buffer.alloc(0).length, Buffer.alloc(2.9).length, Buffer.allocUnsafe(6).length, Buffer.allocUnsafe(6).fill(0).join(""), Buffer.allocUnsafeSlow(2).length);
// from an array: each number takes its low 8 bits
console.log(Buffer.from([1, 2, 3]).join(","), Buffer.from([256, -1, 1.9, 65]).join(","), Buffer.from([]).length);
// from another Buffer / Uint8Array: copy
const src = Buffer.from("abc");
const copy = Buffer.from(src);
copy[0] = 0x7a;
console.log(src.toString(), copy.toString(), Buffer.from(new Uint8Array([104, 105])).toString(), Buffer.from(new Uint16Array([0x4142, 0x143])).join(","));
// from ArrayBuffer: shared
const ab = new ArrayBuffer(6);
const shared = Buffer.from(ab);
const part = Buffer.from(ab, 2, 3);
shared[2] = 9;
part[1] = 8;
console.log(new Uint8Array(ab).join(","), shared.length, part.length, part.byteOffset, part.buffer === ab);
try {
  Buffer.from(ab, 7);
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
try {
  Buffer.from(ab, 2, 5);
} catch (e) {
  console.log((e as Error).message);
}
// concat
const parts = [Buffer.from("ab"), Buffer.from("cde"), Buffer.alloc(0), Buffer.from([0x21])];
console.log(Buffer.concat(parts).toString(), Buffer.concat(parts).length, Buffer.concat([]).length, Buffer.concat(parts, 4).toString(), Buffer.concat(parts, 9).join(","), Buffer.concat(parts, 0).length);
console.log(Buffer.concat([new Uint8Array([65]), Buffer.from("b")]).toString(), Buffer.isBuffer(Buffer.concat([new Uint8Array(1)])));
const joined = Buffer.concat(parts);
joined[0] = 0x58;
console.log(parts[0].toString(), joined.toString());
// byteLength
console.log(Buffer.byteLength("héllo"), Buffer.byteLength(""), Buffer.byteLength("日本語"), Buffer.byteLength("😀"), Buffer.byteLength("abcd", "hex"), Buffer.byteLength("abc", "hex"), Buffer.byteLength("aGVsbG8=", "base64"), Buffer.byteLength("aGVsbG8", "base64"), Buffer.byteLength("hé", "latin1"), Buffer.byteLength("hé", "utf16le"), Buffer.byteLength(src), Buffer.byteLength(new Uint16Array(3)), Buffer.byteLength(new ArrayBuffer(5)));
// Errors
for (const n of [-1, NaN]) {
  try {
    Buffer.alloc(n);
  } catch (e) {
    console.log(e instanceof RangeError, (e as Error).message);
  }
}
try {
  Buffer.concat(parts, -1);
} catch (e) {
  console.log((e as Error).message);
}
