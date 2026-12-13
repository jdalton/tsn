// Written in PPM (P6) format: a text header + raw RGB bytes.
import type { Canvas } from "./canvas.ts";
export function toPpm(c: Canvas): Uint8Array {
  const head = new TextEncoder().encode(`P6\n${c.width} ${c.height}\n255\n`);
  const out = new Uint8Array(head.length + c.width * c.height * 3);
  out.set(head);
  let o = head.length;
  for (let i = 0; i < c.pixels.length; i += 4) {
    out[o++] = c.pixels[i];
    out[o++] = c.pixels[i + 1];
    out[o++] = c.pixels[i + 2];
  }
  return out;
}
export function headerOf(ppm: Uint8Array): string {
  let lines = 0;
  let end = 0;
  while (end < ppm.length && lines < 3) if (ppm[end++] === 10) lines++;
  return new TextDecoder().decode(ppm.subarray(0, end));
}
