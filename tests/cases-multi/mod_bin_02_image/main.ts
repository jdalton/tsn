// Multi-file: draw several rectangles on the canvas, compute brightness, and export PPM.
import { Canvas, luminance } from "./canvas.ts";
import { toPpm, headerOf } from "./ppm.ts";

const c = new Canvas(8, 4);
c.rect(0, 0, 8, 4, 10, 20, 30);
c.rect(1, 1, 3, 2, 300, -5, 127.5);
c.rect(6, 3, 5, 5, 0, 255, 0);
c.set(-1, 0, 1, 1, 1);
for (let y = 0; y < c.height; y++) console.log(c.row(y).join(" "));
const lum = luminance(c);
for (let y = 0; y < c.height; y++) console.log(lum.subarray(y * c.width, (y + 1) * c.width).join(" "));
const ppm = toPpm(c);
console.log(ppm.length, headerOf(ppm).split("\n").join("|"), ppm[ppm.length - 2], ppm.subarray(11, 17).join(","));
console.log(c.pixels instanceof Uint8ClampedArray, c.pixels.length, c.row(0).buffer === c.pixels.buffer, lum.reduce((s, v) => s + v, 0));
