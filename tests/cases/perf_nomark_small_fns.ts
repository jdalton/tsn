// Small functions that do not allocate into a region emit no mark/release (src/codegen/nomark.rs): typed-array reads/writes, .length, direct calls to const arrow functions
// This does not count functions that may call something leaving results in the caller's region. Ones that call such a function (mk) still need a mark, otherwise the region only grows and is never returned / is returned early.
const bits16 = (d: Uint8Array, p: number) => {
  const o = (p / 8) | 0;
  return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16)) >> (p & 7);
};
const put = (d: Uint8Array, i: number, v: number) => {
  d[i] = v;
  d[i + 1] = v >> 8;
  return d.length;
};
const two = (d: Uint8Array, p: number) => bits16(d, p) + bits16(d, p + 3);
// Returns a new array: the result stays in the caller's region
const mk = (n: number): number[] => [n, n + 1, n + 2];
// Calls mk: needs its own mark
const viaMk = (d: Uint8Array, i: number) => d[i] + mk(i).length;
// Allocates internally but does not hand it out: it has its own mark
const sumTmp = (d: Uint8Array, i: number) => {
  const t = [d[i], d[i + 1], d[i + 2]];
  return t[0] + t[1] + t[2];
};
const buf = new Uint8Array(1 << 12);
for (let i = 0; i < buf.length; i++) buf[i] = (i * 2654435761) >>> 24;
let acc = 0;
for (let r = 0; r < 300; r++) {
  for (let p = 0; p < 8 * (buf.length - 8); p += 37) acc = (acc + two(buf, p)) | 0;
  for (let i = 0; i + 3 < buf.length; i += 5) acc = (acc + viaMk(buf, i) + sumTmp(buf, i)) | 0;
  acc = (acc + put(buf, r, acc & 0xffff)) | 0;
}
console.log(acc, bits16(buf, 13), mk(4).join(","));
const arr: number[][] = [];
for (let i = 0; i < 5; i++) arr.push(mk(i));
console.log(arr.map((a) => a.join("-")).join(" "));
