// Find the first occurrence of a byte (a hand-written indexOf).
function find(d: Uint8Array, v: number): number {
  for (let i = 0; i < d.length; i++) if (d[i] === v) return i;
  return -1;
}

function bench(n: number): void {
  const d = fillBytes(n, 1);
  for (let i = 0; i < n; i++) if (d[i] === 255) d[i] = 254;
  d[n - 1] = 255;
  console.log("indexof_u8", n, find(d, 255), find(d, 254), find(d, 77));
  timeit(n, n, () => find(d, 255));
}
