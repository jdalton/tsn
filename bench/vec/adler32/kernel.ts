// Adler-32 exactly as written in fflate 0.8.3 (src/index.ts): blocked form, a closure object with p/d.
type CRCV = {
  p: (d: Uint8Array) => void;
  d: () => number;
};

// Adler32
const adler = (): CRCV => {
  let a = 1, b = 0;
  return {
    p(d) {
      // closures have awful performance
      let n = a, m = b;
      const l = d.length | 0;
      for (let i = 0; i != l;) {
        const e = Math.min(i + 2655, l);
        for (; i < e; ++i) m += n += d[i];
        n = (n & 65535) + 15 * (n >> 16), m = (m & 65535) + 15 * (m >> 16);
      }
      a = n, b = m;
    },
    d() {
      a %= 65521, b %= 65521;
      return (a & 255) << 24 | (a & 0xFF00) << 8 | (b & 255) << 8 | (b >> 8);
    }
  }
}

function adler32(d: Uint8Array): number {
  const h = adler();
  h.p(d);
  return h.d();
}

function bench(n: number): void {
  const d = fillBytes(n, 1);
  console.log("adler32", n, adler32(d) >>> 0);
  timeit(n, n, () => adler32(d) & 1023);
}
