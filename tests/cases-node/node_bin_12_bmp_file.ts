// Generate a small BMP image, write it to a file, read it back and parse the header and pixels
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

function encodeBmp(width: number, height: number, pixel: (x: number, y: number) => number[]): Buffer {
  const rowSize = (width * 3 + 3) & ~3;
  const out = Buffer.alloc(54 + rowSize * height);
  out.write("BM", 0, "ascii");
  out.writeUInt32LE(out.length, 2);
  out.writeUInt32LE(54, 10);
  out.writeUInt32LE(40, 14);
  out.writeInt32LE(width, 18);
  out.writeInt32LE(height, 22);
  out.writeUInt16LE(1, 26);
  out.writeUInt16LE(24, 28);
  out.writeUInt32LE(rowSize * height, 34);
  for (let y = 0; y < height; y++) {
    const row = 54 + (height - 1 - y) * rowSize;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      out[row + x * 3] = b;
      out[row + x * 3 + 1] = g;
      out[row + x * 3 + 2] = r;
    }
  }
  return out;
}
interface Bitmap {
  width: number;
  height: number;
  bpp: number;
  dataOffset: number;
  rowSize: number;
}
function parseBmp(data: Buffer): Bitmap {
  if (data.toString("ascii", 0, 2) !== "BM") throw new Error("not a BMP");
  const width = data.readInt32LE(18);
  const height = data.readInt32LE(22);
  return { width, height, bpp: data.readUInt16LE(28), dataOffset: data.readUInt32LE(10), rowSize: (width * 3 + 3) & ~3 };
}
function pixelAt(data: Buffer, bmp: Bitmap, x: number, y: number): string {
  const o = bmp.dataOffset + (bmp.height - 1 - y) * bmp.rowSize + x * 3;
  return data.subarray(o, o + 3).reverse().toString("hex");
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-bin-bmp-"));
const file = path.join(dir, "gradient.bmp");
const image = encodeBmp(5, 3, (x, y) => [x * 60, y * 120, (x + y) * 40]);
fs.writeFileSync(file, image);
const loaded = fs.readFileSync(file);
const bmp = parseBmp(loaded);
console.log(loaded.length, fs.statSync(file).size, bmp.width, bmp.height, bmp.bpp, bmp.dataOffset, bmp.rowSize);
for (let y = 0; y < bmp.height; y++) {
  const row: string[] = [];
  for (let x = 0; x < bmp.width; x++) row.push(pixelAt(Buffer.from(loaded), bmp, x, y));
  console.log(row.join(" "));
}
console.log(loaded.subarray(0, 18).toString("hex"));
// Average brightness
let total = 0;
for (let i = bmp.dataOffset; i < loaded.length; i++) total += loaded[i];
console.log(total, Math.round(total / (bmp.width * bmp.height * 3)));
try {
  parseBmp(Buffer.from("not an image at all, sorry"));
} catch (e) {
  console.log((e as Error).message);
}
try {
  parseBmp(Buffer.from("BM"));
} catch (e) {
  console.log(e instanceof RangeError, (e as Error).message);
}
fs.rmSync(dir, { recursive: true });
