export {};
// Legacy Buffer uses of older packages: new Buffer(string) is the string's bytes (was an empty / zero-filled buffer), Buffer(x)
// without new (safer-buffer), new Buffer.allocUnsafeSlow(n) (cbor-x).
import { Buffer } from "node:buffer";
const B: any = Buffer;
console.log(new B("abc").length, new B(4).length, new B([1, 2, 3]).length, JSON.stringify(new B("6162", "hex").toString()), JSON.stringify(new B(new B("xy")).toString()));
console.log(B("abc").length, B(4).length, B("abc") instanceof Buffer, B("abc") instanceof Uint8Array, typeof Buffer);
const ByteArrayAllocate: any = typeof Buffer !== "undefined" ? Buffer.allocUnsafeSlow : Uint8Array;
const target = new ByteArrayAllocate(8192);
console.log(target.length, target instanceof Uint8Array, Buffer.allocUnsafeSlow(3).length, Object.keys(Buffer).includes("allocUnsafeSlow"));
// Function.prototype.toString of Buffer (openai's EventStream reads it at module load)
console.log(typeof Function.prototype.toString.call(Buffer), /^(function|class) Buffer\b/.test(Function.prototype.toString.call(Buffer)));
// Buffer's static functions are enumerable (safer-buffer copies them with for-in: asn1, iconv-lite)
const copied: any = {};
for (const k in Buffer) if (Object.prototype.hasOwnProperty.call(Buffer, k)) copied[k] = (Buffer as any)[k];
console.log(["from", "alloc", "allocUnsafe", "allocUnsafeSlow", "isBuffer", "compare", "isEncoding", "concat", "byteLength", "of", "poolSize"].map(k => k + ":" + typeof copied[k]).join(" "));
console.log(copied.isBuffer(Buffer.from("x")), copied.isBuffer("x"), copied.byteLength("héllo"), Object.keys(Buffer).includes("prototype"), Buffer.isBuffer(copied.from("ab")));
