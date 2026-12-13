// node:string_decoder (v2 built-in module)
import { StringDecoder } from "node:string_decoder";

const show = (s: string): string => JSON.stringify(s);
const euro = Buffer.from("€"); // e2 82 ac
const d = new StringDecoder("utf8");
console.log((d as unknown as { encoding: string }).encoding, show(d.write(euro.subarray(0, 1))), show(d.write(euro.subarray(1, 2))), show(d.write(euro.subarray(2))));
console.log(show(d.write(Buffer.from([0xf0, 0x9f]))), show(d.end()), show(d.write(Buffer.from("ok"))));
console.log(show(d.write(Buffer.from([0xe2, 0x41]))), show(d.end(Buffer.from([0xe2]))));
const chunks = Buffer.from("héllo wörld 😀 ✓ end");
const d2 = new StringDecoder();
let out = "";
for (let i = 0; i < chunks.length; i++) out += d2.write(chunks.subarray(i, i + 1));
console.log(show(out + d2.end()));
const u = new StringDecoder("utf16le");
const ub = Buffer.from("a😀b", "utf16le");
console.log(show(u.write(ub.subarray(0, 3))), show(u.write(ub.subarray(3, 5))), show(u.write(ub.subarray(5))), show(u.end()));
const b = new StringDecoder("base64");
console.log(show(b.write(Buffer.from("hell"))), show(b.write(Buffer.from("o!"))), show(b.end(Buffer.from("x"))));
for (const e of ["hex", "latin1", "ascii", "UTF-8", "ucs2", "binary"]) {
  const x = new StringDecoder(e as BufferEncoding);
  console.log(e, (x as unknown as { encoding: string }).encoding, show(x.write(Buffer.from([0x68, 0xe9, 0x7f]))), show(x.end()));
}
console.log(show(new StringDecoder("utf8").write(new Uint8Array([0x68, 0x69]))));
console.log(show(new StringDecoder().write("as is")));
try {
  new StringDecoder("nope" as BufferEncoding);
} catch (e) {
  const err = e as Error & { code?: string };
  console.log(err.name, err.code, err.message);
}
