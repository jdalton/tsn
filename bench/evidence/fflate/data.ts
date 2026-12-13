// Two 4 MiB inputs, same as t-fflate/tsn-run/benchc.ts: bin (pseudo-random bytes, 1 in every 5 is a decimal) and txt (repeated words, high compression ratio).
export const N = 4 * 1024 * 1024;
export function makeBin(): Uint8Array {
  const data = new Uint8Array(N);
  let x = 12345;
  for (let i = 0; i < N; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    data[i] = (i % 5 === 0) ? (i & 127) : (x >>> 16) & 255;
  }
  return data;
}
export function makeTxt(): Uint8Array {
  const words = ['alpha ', 'beta ', 'gamma ', 'delta\n', 'epsilon ', 'zeta ', 'eta, ', 'theta. '];
  const txt = new Uint8Array(N);
  let x = 99;
  let tp = 0;
  while (tp < N) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const w = words[(x >>> 16) & 7];
    for (let j = 0; j < w.length && tp < N; j++) txt[tp++] = w.charCodeAt(j);
  }
  return txt;
}
export function sum32(b: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < b.length; i++) s = (s * 31 + b[i]) % 1000000007;
  return s;
}
