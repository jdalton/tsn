// Parse binary file headers: build a BMP header and a PNG IHDR chunk, then parse them back out.
interface BmpInfo {
  size: number;
  offset: number;
  width: number;
  height: number;
  bpp: number;
}
function makeBmp(width: number, height: number): Uint8Array {
  const rowSize = Math.floor((24 * width + 31) / 32) * 4;
  const size = 54 + rowSize * height;
  const out = new Uint8Array(size);
  const v = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  v.setUint32(2, size, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setInt32(18, width, true);
  v.setInt32(22, -height, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, rowSize * height, true);
  return out;
}
function parseBmp(data: Uint8Array): BmpInfo | undefined {
  if (data.length < 54 || data[0] !== 0x42 || data[1] !== 0x4d) return undefined;
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return { size: v.getUint32(2, true), offset: v.getUint32(10, true), width: v.getInt32(18, true), height: v.getInt32(22, true), bpp: v.getUint16(28, true) };
}
const bmp = makeBmp(5, 3);
const info = parseBmp(bmp);
if (info) console.log(info.size, info.offset, info.width, info.height, info.bpp, bmp.length);
console.log(parseBmp(new Uint8Array(10)) === undefined, parseBmp(new Uint8Array(60)) === undefined);
// A header embedded in a larger buffer: the view's offset must be accounted for.
const padded = new Uint8Array(bmp.length + 7);
padded.set(bmp, 7);
const info2 = parseBmp(padded.subarray(7));
console.log(info2?.width, info2?.height, info2?.size);

// PNG: 8-byte signature + chunks (length, type, data, checksum).
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
function makeIhdr(width: number, height: number, depth: number, colorType: number): Uint8Array {
  const out = new Uint8Array(8 + 4 + 4 + 13 + 4);
  out.set(PNG_SIG);
  const v = new DataView(out.buffer);
  v.setUint32(8, 13);
  out.set([0x49, 0x48, 0x44, 0x52], 12);
  v.setUint32(16, width);
  v.setUint32(20, height);
  v.setUint8(24, depth);
  v.setUint8(25, colorType);
  return out;
}
function isPng(data: Uint8Array): boolean {
  if (data.length < 8) return false;
  for (let i = 0; i < 8; i++) if (data[i] !== PNG_SIG[i]) return false;
  return true;
}
function chunkType(data: Uint8Array, at: number): string {
  const names = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 4; i++) s += names[data[at + i] - 65];
  return s;
}
const png = makeIhdr(640, 480, 8, 6);
const pv = new DataView(png.buffer);
console.log(isPng(png), isPng(bmp), pv.getUint32(8), chunkType(png, 12), pv.getUint32(16), pv.getUint32(20), pv.getUint8(24), pv.getUint8(25));
