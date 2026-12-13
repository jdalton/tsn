// A hand-written UTF-8 encoder and decoder, compared against TextEncoder / TextDecoder
function encodeUtf8(points: number[]): Uint8Array {
  let size = 0;
  for (const cp of points) size += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
  const out = new Uint8Array(size);
  let o = 0;
  for (const cp of points) {
    if (cp < 0x80) out[o++] = cp;
    else if (cp < 0x800) {
      out[o++] = 0xc0 | (cp >> 6);
      out[o++] = 0x80 | (cp & 0x3f);
    } else if (cp < 0x10000) {
      out[o++] = 0xe0 | (cp >> 12);
      out[o++] = 0x80 | ((cp >> 6) & 0x3f);
      out[o++] = 0x80 | (cp & 0x3f);
    } else {
      out[o++] = 0xf0 | (cp >> 18);
      out[o++] = 0x80 | ((cp >> 12) & 0x3f);
      out[o++] = 0x80 | ((cp >> 6) & 0x3f);
      out[o++] = 0x80 | (cp & 0x3f);
    }
  }
  return out;
}
function decodeUtf8(data: Uint8Array): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < data.length) {
    const b = data[i];
    if (b < 0x80) {
      out.push(b);
      i += 1;
    } else if (b < 0xe0) {
      out.push(((b & 0x1f) << 6) | (data[i + 1] & 0x3f));
      i += 2;
    } else if (b < 0xf0) {
      out.push(((b & 0x0f) << 12) | ((data[i + 1] & 0x3f) << 6) | (data[i + 2] & 0x3f));
      i += 3;
    } else {
      out.push(((b & 0x07) << 18) | ((data[i + 1] & 0x3f) << 12) | ((data[i + 2] & 0x3f) << 6) | (data[i + 3] & 0x3f));
      i += 4;
    }
  }
  return out;
}
const enc = new TextEncoder();
function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
console.log(encodeUtf8([0x41, 0xe9, 0x20ac, 0x1f600]).join(" "));
console.log(decodeUtf8(new Uint8Array([0x41, 0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80])).map((p) => p.toString(16)).join(" "));
console.log(sameBytes(encodeUtf8([0x41, 0xe9, 0x20ac, 0x1f600]), enc.encode("Aé€😀")));
console.log(decodeUtf8(enc.encode("héllo, 世界 🌍")).length, decodeUtf8(enc.encode("")).length);
const texts = ["ascii", "üñ", "中文", "🙂🙃"];
const points = [[0x61, 0x73, 0x63, 0x69, 0x69], [0xfc, 0xf1], [0x4e2d, 0x6587], [0x1f642, 0x1f643]];
for (let i = 0; i < texts.length; i++) {
  const mine = encodeUtf8(points[i]);
  console.log(sameBytes(mine, enc.encode(texts[i])), mine.length, decodeUtf8(enc.encode(texts[i])).join(",") === points[i].join(","));
}
// Code points at the boundaries
for (const cp of [0x7f, 0x80, 0x7ff, 0x800, 0xffff, 0x10000, 0x10ffff]) {
  const b = encodeUtf8([cp]);
  console.log(cp.toString(16), b.length, b.join(" "), decodeUtf8(b)[0] === cp);
}
// Count how many characters are in the bytes (not counting continuation bytes)
function countChars(data: Uint8Array): number {
  let n = 0;
  for (const b of data) if ((b & 0xc0) !== 0x80) n++;
  return n;
}
console.log(countChars(enc.encode("aé日😀")), countChars(enc.encode("")), countChars(enc.encode("plain")));
// Truncate at a character boundary to no more than n bytes
function truncate(data: Uint8Array, max: number): Uint8Array {
  if (data.length <= max) return data;
  let end = max;
  while (end > 0 && (data[end] & 0xc0) === 0x80) end--;
  return data.subarray(0, end);
}
const dec = new TextDecoder();
const sample = enc.encode("日本語テキスト");
console.log(dec.decode(truncate(sample, 7)), dec.decode(truncate(sample, 9)), dec.decode(truncate(sample, 2)) === "", dec.decode(truncate(sample, 100)));
