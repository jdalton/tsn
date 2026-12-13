// Typed arrays and JSON: stringify produces {"0":…,"1":…} (not an array); to store as an array, first convert to a plain array
const u = new Uint8Array([1, 2, 255]);
console.log(JSON.stringify(u), JSON.stringify(new Uint8Array(0)), JSON.stringify(new Int16Array([-1, 300])));
console.log(JSON.stringify(new Float64Array([1.5, NaN, Infinity, -0])), JSON.stringify(new Float32Array([0.1])));
console.log(JSON.stringify({ id: 1, data: u }), JSON.stringify([u, u.subarray(1)]));
console.log(JSON.stringify(new ArrayBuffer(4)), JSON.stringify(new DataView(new ArrayBuffer(2))), JSON.stringify({ b: new ArrayBuffer(1) }));
console.log(JSON.stringify(new TextEncoder()), JSON.stringify(new TextDecoder()));
console.log(JSON.stringify(u, null, 2));
const boxed: unknown = u;
console.log(JSON.stringify(boxed), JSON.stringify([boxed, 1, "x"]));
// Store as a plain array and read it back
const text = JSON.stringify({ name: "blob", bytes: Array.from(u) });
console.log(text);
interface Saved {
  name: string;
  bytes: number[];
}
const loaded = JSON.parse(text) as Saved;
const restored = new Uint8Array(loaded.bytes);
console.log(restored.join(","), restored.length, loaded.name);
// Store as a hexadecimal string
function toHex(data: Uint8Array): string {
  let s = "";
  for (const b of data) s += b.toString(16).padStart(2, "0");
  return s;
}
function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
const doc = JSON.stringify({ hex: toHex(u), length: u.length });
const parsed = JSON.parse(doc) as { hex: string; length: number };
console.log(doc, fromHex(parsed.hex).join(","), fromHex(parsed.hex).length === parsed.length);
// Encode JSON text into bytes and then decode it
const bytes = new TextEncoder().encode(JSON.stringify({ msg: "héllo ✓", n: [1, 2] }));
const again = JSON.parse(new TextDecoder().decode(bytes)) as { msg: string; n: number[] };
console.log(bytes.length, again.msg, again.n.join("+"));
