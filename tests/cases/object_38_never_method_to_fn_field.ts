// A method that only throws (return type never) placed into a function field that returns a value (@noble/curves' FROST: noRoots' roots() { throw ... })
type Roots = {
  info: { n: number };
  roots(bits: number): bigint[];
  omega(bits: number): bigint;
  clear(): void;
};
const msg = 'roots are unavailable';
const noRoots: Roots = {
  info: { n: 0 },
  roots() {
    throw new Error(msg);
  },
  omega() {
    throw new Error(msg + '!');
  },
  clear() {},
};
function use(r: Roots, b: number): string {
  try {
    return r.roots(b).join(',');
  } catch (e) {
    return 'E:' + (e as Error).message;
  }
}
const real: Roots = { info: { n: 2 }, roots: (b) => [BigInt(b), 2n], omega: (b) => BigInt(b) * 3n, clear() {} };
console.log(use(noRoots, 3), use(real, 4));
try {
  noRoots.omega(1);
} catch (e) {
  console.log((e as Error).message);
}
noRoots.clear();
console.log(real.omega(5));
