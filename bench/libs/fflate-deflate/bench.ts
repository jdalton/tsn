// Library perf gate (bench/libs): fflate deflate/gzip/zlib on 4 MB of binary-ish and text-ish data, fixed inputs.
// stdout: checksums only (compared against Node); time is measured outside (whole process, fastest of N).
import { deflateSync, gzipSync, zlibSync } from './src/index.ts';

const N = 4 * 1024 * 1024;
const data = new Uint8Array(N);
let x = 12345;
for (let i = 0; i < N; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  data[i] = (i % 5 === 0) ? (i & 127) : (x >>> 16) & 255;
}
const words = ['alpha ', 'beta ', 'gamma ', 'delta\n', 'epsilon ', 'zeta ', 'eta, ', 'theta. '];
const txt = new Uint8Array(N);
let tp = 0;
while (tp < N) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  const w = words[(x >>> 16) & 7];
  for (let j = 0; j < w.length && tp < N; j++) txt[tp++] = w.charCodeAt(j);
}
function sum(b: Uint8Array): number {
  let a = 0;
  for (let i = 0; i < b.length; i++) a = (a * 31 + b[i]) >>> 0;
  return a;
}
for (const [nm, d] of [['bin', data], ['txt', txt]] as [string, Uint8Array][]) {
  const a = deflateSync(d);
  const b = gzipSync(d, { mtime: 0 });
  const c = zlibSync(d, { level: 9 });
  const e = deflateSync(d, { level: 1 });
  console.log(nm, a.length, sum(a), b.length, sum(b), c.length, sum(c), e.length, sum(e));
}
