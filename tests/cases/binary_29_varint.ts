// Variable-length integers (LEB128) and zigzag: encode, decode, round-trip.
function encodeVarint(value: number, out: number[]): void {
  let v = value;
  while (v >= 0x80) {
    out.push((v % 0x80) | 0x80);
    v = Math.floor(v / 0x80);
  }
  out.push(v);
}
function decodeVarint(data: Uint8Array, at: number): number[] {
  let result = 0;
  let scale = 1;
  let pos = at;
  while (pos < data.length) {
    const b = data[pos++];
    result += (b & 0x7f) * scale;
    if ((b & 0x80) === 0) return [result, pos];
    scale *= 0x80;
  }
  return [-1, pos];
}
function zigzag(n: number): number {
  return n >= 0 ? n * 2 : -n * 2 - 1;
}
function unzigzag(n: number): number {
  return n % 2 === 0 ? n / 2 : -(n + 1) / 2;
}
const values = [0, 1, 127, 128, 300, 16383, 16384, 2097151, 268435455, 4294967295, 2 ** 40 + 5];
const scratch: number[] = [];
for (const v of values) encodeVarint(v, scratch);
const packed = new Uint8Array(scratch);
console.log(packed.length, packed.subarray(0, 12).join(" "));
let pos = 0;
const decoded: number[] = [];
while (pos < packed.length) {
  const [v, next] = decodeVarint(packed, pos);
  decoded.push(v);
  pos = next;
}
console.log(decoded.join(" "), decoded.length === values.length, decoded.every((v, i) => v === values[i]));
const signed = [0, -1, 1, -2, 2, -64, 64, -65, 1000000, -1000000];
const sbuf: number[] = [];
for (const s of signed) encodeVarint(zigzag(s), sbuf);
const sp = new Uint8Array(sbuf);
console.log(sp.length, sp.join(" "));
pos = 0;
let line = "";
while (pos < sp.length) {
  const [v, next] = decodeVarint(sp, pos);
  line += unzigzag(v) + " ";
  pos = next;
}
console.log(line);
// Truncated input.
console.log(decodeVarint(new Uint8Array([0x80, 0x80]), 0).join(","), decodeVarint(new Uint8Array(0), 0).join(","));
// Several length-prefixed strings.
function packStrings(items: string[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: number[] = [];
  for (const s of items) {
    const b = enc.encode(s);
    encodeVarint(b.length, parts);
    for (const x of b) parts.push(x);
  }
  return new Uint8Array(parts);
}
function unpackStrings(data: Uint8Array): string[] {
  const dec = new TextDecoder();
  const out: string[] = [];
  let p = 0;
  while (p < data.length) {
    const [len, next] = decodeVarint(data, p);
    out.push(dec.decode(data.subarray(next, next + len)));
    p = next + len;
  }
  return out;
}
let long = "";
for (let i = 0; i < 40; i++) long += "长字符串";
const ps = packStrings(["", "a", "héllo", long, "end"]);
const us = unpackStrings(ps);
console.log(ps.length, us.length, us[0] === "", us[1], us[2], us[3] === long, us[4]);
