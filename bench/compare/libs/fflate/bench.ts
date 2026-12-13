// fflate 0.8.3 同步 API 的性能：每项跑 RUNS 次，取最短的一次（ms 打 stderr，结果摘要打 stdout）。
import { gzipSync, gunzipSync, deflateSync, inflateSync, zlibSync, unzlibSync } from './src/index.ts';

const RUNS = 5;
const N = 4 * 1024 * 1024;
const data = new Uint8Array(N);
let x = 12345;
for (let i = 0; i < N; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  data[i] = (i % 5 === 0) ? (i & 127) : (x >>> 16) & 255;
}
// 文本味的数据：重复的词，压缩率高
const words = ['alpha ', 'beta ', 'gamma ', 'delta\n', 'epsilon ', 'zeta ', 'eta, ', 'theta. '];
const txt = new Uint8Array(N);
let tp = 0;
while (tp < N) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  const w = words[(x >>> 16) & 7];
  for (let j = 0; j < w.length && tp < N; j++) txt[tp++] = w.charCodeAt(j);
}
const hex8 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < 8; ++i) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
  return s;
};
const only = process.argv.length > 2 ? process.argv[2] : '';
function run(name: string, f: () => Uint8Array): void {
  if (only !== '' && name !== only) return;
  let best = 1e9;
  let r: Uint8Array = f();
  for (let k = 0; k < RUNS; k++) {
    const t0 = Date.now();
    r = f();
    const dt = Date.now() - t0;
    if (dt < best) best = dt;
  }
  console.log(name, r.length, hex8(r));
  console.error(name + ' ' + best + ' ms');
}

const sets: [string, Uint8Array][] = [['bin', data], ['txt', txt]];
for (const [nm, d] of sets) {
  const gz = gzipSync(d, { mtime: 0 });
  const df = deflateSync(d);
  const zl = zlibSync(d);
  run(nm + ' deflateSync', () => deflateSync(d));
  run(nm + ' deflateSync-1', () => deflateSync(d, { level: 1 }));
  run(nm + ' deflateSync-9', () => deflateSync(d, { level: 9 }));
  run(nm + ' inflateSync', () => inflateSync(df));
  run(nm + ' gzipSync', () => gzipSync(d, { mtime: 0 }));
  run(nm + ' gunzipSync', () => gunzipSync(gz));
  run(nm + ' zlibSync', () => zlibSync(d));
  run(nm + ' unzlibSync', () => unzlibSync(zl));
}
if (only === '' || only === 'small-gzip') {
const small = data.subarray(0, 128);
let best = 1e9;
let acc = 0;
for (let k = 0; k < RUNS; k++) {
  const t0 = Date.now();
  acc = 0;
  for (let i = 0; i < 20000; i++) acc = (acc + gzipSync(small, { mtime: 0 })[10]) & 0xffff;
  const dt = Date.now() - t0;
  if (dt < best) best = dt;
}
console.log('small-gzip', acc);
console.error('small-gzip ' + best + ' ms');
}
