// Buffer is a subclass of Uint8Array: it can be passed to functions taking Uint8Array and use all its methods; TextEncoder / TextDecoder interoperate with Buffer
function sum(data: Uint8Array): number {
  let s = 0;
  for (const b of data) s += b;
  return s;
}
function describe(x: unknown): string {
  if (Buffer.isBuffer(x)) return "Buffer(" + x.length + ")";
  if (x instanceof Uint8Array) return "Uint8Array(" + x.length + ")";
  if (ArrayBuffer.isView(x)) return "view";
  return typeof x;
}
const b = Buffer.from([1, 2, 3, 250]);
console.log(sum(b), sum(b.subarray(1)), describe(b), describe(new Uint8Array(b)), describe(b.buffer), describe(new DataView(new ArrayBuffer(1))), describe("s"));
console.log(b instanceof Uint8Array, b instanceof Buffer, new Uint8Array(2) instanceof Buffer, ArrayBuffer.isView(b), typeof b);
// Uint8Array methods on Buffer
console.log(b.length, b.byteLength, b[3], b[9], b.at(-1), b.join("-"), b.includes(250), b.reduce((s, x) => s + x, 0), b.some((x) => x > 200), [...b].length, Array.from(b).join(","));
b[0] = 300;
b[1] += 1;
b.set([9, 9], 2);
b.reverse();
console.log(b.join(","), b.fill(7, 1, 3).join(","), b.copyWithin(0, 2).join(","), b.sort().join(","));
for (const x of b.subarray(0, 2)) console.log(x);
// Interoperate with TextEncoder / TextDecoder
const enc = new TextEncoder().encode("héllo");
console.log(Buffer.from(enc).toString(), Buffer.from(enc).equals(enc), new TextDecoder().decode(Buffer.from("wörld")), Buffer.from("x").equals(new TextEncoder().encode("x")));
console.log(describe(enc), describe(Buffer.from(enc)), Buffer.from(enc.buffer).length, Buffer.byteLength("héllo") === enc.length);
// String or byte arguments
function toBuffer(x: string | Uint8Array): Buffer {
  return typeof x === "string" ? Buffer.from(x) : Buffer.from(x);
}
console.log(toBuffer("ab").toString("hex"), toBuffer(new Uint8Array([0xab])).toString("hex"), toBuffer(b).length);
// Arrays and Maps of Buffers
const chunks: Buffer[] = [];
for (const word of ["alpha", "beta", "gamma"]) chunks.push(Buffer.from(word));
const whole = Buffer.concat(chunks);
console.log(whole.toString(), chunks.map((c) => c.length).join(","), chunks.reduce((n, c) => n + c.length, 0) === whole.length);
const cache = new Map<string, Buffer>();
cache.set("k", Buffer.from("value"));
console.log(cache.get("k")?.toString(), cache.get("x")?.toString(), cache.get("k")?.length);
// Nullable Buffer
function maybe(flag: boolean): Buffer | undefined {
  return flag ? Buffer.from("yes") : undefined;
}
console.log(maybe(true)?.toString(), maybe(false)?.toString(), maybe(true)?.length ?? -1, maybe(false)?.length ?? -1);
// Fields in a class
class Message {
  body: Buffer;
  constructor(text: string) {
    this.body = Buffer.from(text);
  }
  get size(): number {
    return this.body.length;
  }
  hex(): string {
    return this.body.toString("hex");
  }
}
const m = new Message("hey");
console.log(m.size, m.hex(), m.body.toString("base64"));
