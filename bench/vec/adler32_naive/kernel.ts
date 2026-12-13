// Adler-32 in its textbook form: both sums reduced modulo 65521 on every byte.
function adler32(d: Uint8Array): number {
  let a = 1, b = 0;
  for (let i = 0; i < d.length; i++) {
    a = (a + d[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function bench(n: number): void {
  const d = fillBytes(n, 1);
  console.log("adler32_naive", n, adler32(d));
  timeit(n, n, () => adler32(d) & 1023);
}
