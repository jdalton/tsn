// Buffer and JSON: stringify yields { type: "Buffer", data: [...] }; the common practice is to store as base64
const b = Buffer.from("hi!");
console.log(JSON.stringify(b), JSON.stringify(Buffer.alloc(0)), JSON.stringify({ payload: b, n: 1 }), JSON.stringify([b.subarray(1)]));
console.log(JSON.stringify(b, null, 1));
const asU8: Uint8Array = b;
const boxed: unknown = b;
console.log(JSON.stringify(asU8), JSON.stringify(boxed), JSON.stringify(new Uint8Array(b)));
// Read back from { type, data }
interface BufferJson {
  type: string;
  data: number[];
}
const parsed = JSON.parse(JSON.stringify(b)) as BufferJson;
const back = Buffer.from(parsed.data);
console.log(parsed.type, back.toString(), back.equals(b));
// A message stored as base64
interface Envelope {
  id: number;
  encoding: string;
  body: string;
}
function wrap(id: number, data: Uint8Array): string {
  const env: Envelope = { id, encoding: "base64", body: Buffer.from(data).toString("base64") };
  return JSON.stringify(env);
}
function unwrap(text: string): Buffer {
  const env = JSON.parse(text) as Envelope;
  return Buffer.from(env.body, env.encoding as BufferEncoding);
}
const wire = wrap(7, new Uint8Array([0, 255, 16, 32]));
console.log(wire, unwrap(wire).join(","), unwrap(wrap(8, Buffer.from("héllo ✓"))).toString());
// Byte count of the JSON text
const doc = JSON.stringify({ text: "日本語", list: [1, 2, 3] });
console.log(doc.length, Buffer.byteLength(doc), Buffer.from(doc).length, JSON.parse(Buffer.from(doc).toString()).text);
