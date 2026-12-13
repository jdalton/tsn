// Library perf gate (bench/libs): fflate inflate/gunzip of 4 MB inputs compressed once, decompressed 6 times each.
import { deflateSync, inflateSync, gzipSync, gunzipSync } from './src/index.ts';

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
const dfB = deflateSync(data, { level: 1 }), dfT = deflateSync(txt, { level: 1 });
const gzB = gzipSync(data, { mtime: 0, level: 1 }), gzT = gzipSync(txt, { mtime: 0, level: 1 });
let acc = 0;
for (let r = 0; r < 6; r++) {
  for (const z of [dfB, dfT]) { const o = inflateSync(z); acc = (acc + o.length + o[r * 1000 + 7]) >>> 0; }
  for (const z of [gzB, gzT]) { const o = gunzipSync(z); acc = (acc + o.length + o[r * 777 + 3]) >>> 0; }
}
console.log('inflate', dfB.length, dfT.length, gzB.length, gzT.length, acc);
