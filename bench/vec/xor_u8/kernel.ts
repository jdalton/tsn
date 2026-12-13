// out[i] = a[i] ^ b[i] over three Uint8Arrays.
function xorInto(a: Uint8Array, b: Uint8Array, out: Uint8Array): void {
  for (let i = 0; i < out.length; i++) out[i] = a[i] ^ b[i];
}

function hashBytes(d: Uint8Array): number {
  let h = 0;
  for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) | 0;
  return h;
}

function bench(n: number): void {
  const a = fillBytes(n, 1), b = fillBytes(n, 2), out = new Uint8Array(n);
  xorInto(a, b, out);
  console.log("xor_u8", n, hashBytes(out));
  timeit(n, n, () => { xorInto(a, b, out); return out[n >> 1]; });
}
