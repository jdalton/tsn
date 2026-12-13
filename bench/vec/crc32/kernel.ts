// CRC-32 exactly as written in fflate 0.8.3 (src/index.ts): table-driven, a closure object with p/d.
type CRCV = {
  p: (d: Uint8Array) => void;
  d: () => number;
};

// CRC32 table
const crct = /*#__PURE__*/ (() => {
  const t = new Int32Array(256);
  for (let i = 0; i < 256; ++i) {
    let c = i, k = 9;
    while (--k) c = ((c & 1) && -306674912) ^ (c >>> 1);
    t[i] = c;
  }
  return t;
})();

// CRC32
const crc = (): CRCV => {
  let c = -1;
  return {
    p(d) {
      // closures have awful performance
      let cr = c;
      for (let i = 0; i < d.length; ++i) cr = crct[(cr & 255) ^ d[i]] ^ (cr >>> 8);
      c = cr;
    },
    d() { return ~c; }
  }
}

function crc32(d: Uint8Array): number {
  const h = crc();
  h.p(d);
  return h.d();
}

function bench(n: number): void {
  const d = fillBytes(n, 1);
  console.log("crc32", n, crc32(d) >>> 0);
  timeit(n, n, () => crc32(d) & 1023);
}
