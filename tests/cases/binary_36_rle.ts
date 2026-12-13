// Run-length encoding: compress, decompress, round-trip.
function rleEncode(data: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  while (i < data.length) {
    const v = data[i];
    let run = 1;
    while (i + run < data.length && data[i + run] === v && run < 255) run++;
    out.push(run, v);
    i += run;
  }
  return new Uint8Array(out);
}
function rleDecode(data: Uint8Array): Uint8Array {
  let total = 0;
  for (let i = 0; i < data.length; i += 2) total += data[i];
  const out = new Uint8Array(total);
  let o = 0;
  for (let i = 0; i + 1 < data.length; i += 2) {
    out.fill(data[i + 1], o, o + data[i]);
    o += data[i];
  }
  return out;
}
function same(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
const cases: Uint8Array[] = [
  new Uint8Array(0),
  new Uint8Array([7]),
  new Uint8Array([1, 1, 1, 2, 2, 3]),
  new Uint8Array(10).fill(9),
  new Uint8Array(600).fill(4),
  new Uint8Array([1, 2, 3, 4, 5]),
];
for (const c of cases) {
  const e = rleEncode(c);
  const d = rleDecode(e);
  console.log(c.length, e.length, e.subarray(0, 8).join(" "), same(c, d));
}
// A small bitmap (one pixel per byte).
const W = 16;
const H = 6;
const img = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img[y * W + x] = x > y && x < W - y ? 1 : 0;
for (let y = 0; y < H; y++) console.log(img.subarray(y * W, (y + 1) * W).join(""));
const packed = rleEncode(img);
console.log(img.length, packed.length, same(rleDecode(packed), img), packed.join(","));
