// Byte histogram into a Uint32Array(256).
function histogram(d: Uint8Array, h: Uint32Array): void {
  h.fill(0);
  for (let i = 0; i < d.length; i++) h[d[i]]++;
}

function bench(n: number): void {
  const d = fillBytes(n, 1), h = new Uint32Array(256);
  histogram(d, h);
  let c = 0;
  for (let i = 0; i < 256; i++) c = (Math.imul(c, 31) + h[i]) | 0;
  console.log("hist_u8", n, c, h[0], h[255]);
  timeit(n, n, () => { histogram(d, h); return h[7]; });
}
