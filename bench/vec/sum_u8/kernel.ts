// Sum of the bytes of a Uint8Array.
function sum(d: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < d.length; i++) s += d[i];
  return s;
}

function bench(n: number): void {
  const d = fillBytes(n, 1);
  console.log("sum_u8", n, sum(d));
  timeit(n, n, () => sum(d));
}
