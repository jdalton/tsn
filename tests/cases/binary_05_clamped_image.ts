// Uint8ClampedArray: adjust brightness and contrast like processing image pixels.
const px = new Uint8ClampedArray(8);
px[0] = 300; px[1] = -20; px[2] = 0.5; px[3] = 1.5; px[4] = 2.5; px[5] = 254.5; px[6] = NaN; px[7] = 127.49;
console.log(px.join(" "));

function brighten(pixels: Uint8ClampedArray, amount: number): void {
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] += amount;
    pixels[i + 1] += amount;
    pixels[i + 2] += amount;
  }
}
function contrast(pixels: Uint8ClampedArray, factor: number): void {
  for (let i = 0; i < pixels.length; i++) {
    if (i % 4 === 3) continue;
    pixels[i] = (pixels[i] - 128) * factor + 128;
  }
}
const img = new Uint8ClampedArray([10, 128, 250, 255, 0, 64, 200, 128]);
brighten(img, 20);
console.log(img.join(" "));
contrast(img, 1.5);
console.log(img.join(" "));
brighten(img, -300);
console.log(img.join(" "));
// Grayscale: weighted average, round half to even.
const rgb = new Uint8ClampedArray([255, 0, 0, 0, 255, 0, 0, 0, 255, 10, 20, 31]);
const gray = new Uint8ClampedArray(rgb.length / 3);
for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
console.log(gray.join(" "));
const half = new Uint8ClampedArray([0.5, 1.5, 2.5, 3.5, 4.5]);
console.log(half.join(" "), half instanceof Uint8ClampedArray);
