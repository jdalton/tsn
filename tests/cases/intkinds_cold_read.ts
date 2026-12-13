// w-intkinds: a position-type local fed from a fixed-storage location whose kind is F64 (a field, a return value) but which only
// receives integer-shaped values. The local's integer copy converts the read with a check and continues in the F64 copy when the
// value is NaN, -0, fractional or beyond ±2^50 (codegen/coldread.rs). Every value class is fed in; output compared with Node.
type St = { p: number; n: number };
// the return value: p is an integer only thanks to the cold path (`p += k * m` with unbounded factors), so ret(adv) is F64
function adv(d: Uint8Array, p: number, k: number, m: number): number {
  p += d[p & 7] & 1;
  p += k * m;
  return p;
}
function scan(st: St, d: Uint8Array, kx: number, mx: number): string {
  const k = Math.floor(kx), m = Math.trunc(mx); // integers, or NaN / ±Infinity / -0 / huge (K1's cold path)
  let pos = st.p;                       // field read (cold)
  let acc = 0;
  for (let i = 0; i < st.n; ++i) {
    acc += d[pos & 7] ^ (pos >> 3);
    pos = adv(d, pos, k, m);            // return-value read (cold)
  }
  st.p = pos;
  st.p = st.p * m;                       // unbounded product: the field is F64 in the strict rules
  return acc + " " + pos + " " + st.p + " " + (1 / pos);
}
// -0 read from the field: the integer copy cannot hold it (1 / pos must stay -Infinity)
function first(st: St, d: Uint8Array): number {
  let pos = st.p;
  const b = d[pos & 7];
  return b + 1 / pos;
}
function run(K0: number): void {
  const K = Math.floor(K0);
  const d = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const cases: [number, number, number][] = [
    [0, 1, 1], [3, 2, 3], [5, 1.5, 1], [1, 0.5, 3], [2, -1, 0], [1, 2, -0.5], [0, -0.5, 1], [0, 1e300, 10], [7, 2 ** 40, 2 ** 20],
    [0, NaN, 1], [0, 1, NaN], [0, -0, 1], [0, 1, -1], [0, 2 ** 52, 3], [4, -(2 ** 51), 1], [0, Infinity, 0],
  ];
  for (const [p, k, m] of cases) {
    const st: St = { p: 0, n: 4 };
    st.p = Math.floor(p + K) * (K + 1);
    console.log(p, k, m, "|", scan(st, d, k, m), "|", scan(st, d, 1, 1));
  }
  // the field starts out with values the integer copy cannot hold
  for (const p0 of [NaN, -0, 0.5, 2 ** 53, -(2 ** 60), 1125899906842624, 1125899906842625]) {
    const st: St = { p: 0, n: 3 };
    st.p = Math.floor(p0 - K) * (K + 1); // integer-shaped, but any of the values above
    console.log(p0, "|", first(st, d), scan(st, d, 1, 2));
  }
}
run([0][0]);
