// An RGBA canvas.
export class Canvas {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8ClampedArray(width * height * 4);
  }
  set(x: number, y: number, r: number, g: number, b: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const o = (y * this.width + x) * 4;
    this.pixels[o] = r;
    this.pixels[o + 1] = g;
    this.pixels[o + 2] = b;
    this.pixels[o + 3] = 255;
  }
  rect(x0: number, y0: number, w: number, h: number, r: number, g: number, b: number): void {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, r, g, b);
  }
  row(y: number): Uint8ClampedArray {
    return this.pixels.subarray(y * this.width * 4, (y + 1) * this.width * 4);
  }
}
export function luminance(c: Canvas): Uint8Array {
  const out = new Uint8Array(c.width * c.height);
  for (let i = 0; i < out.length; i++) out[i] = (c.pixels[i * 4] * 299 + c.pixels[i * 4 + 1] * 587 + c.pixels[i * 4 + 2] * 114) / 1000;
  return out;
}
