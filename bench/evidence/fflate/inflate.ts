// fflate inflateSync: first compress bin and txt (not timed), decompress each once for warmup (not timed), then decompress each 4 times. Only time the decompression: stderr prints `ms <milliseconds>`.
import { deflateSync, inflateSync } from './src/index.ts';
import { makeBin, makeTxt, sum32 } from './data.ts';
const bin = deflateSync(makeBin());
const txt = deflateSync(makeTxt());
inflateSync(bin);
inflateSync(txt);
let sa = 0;
let sb = 0;
const t0 = Date.now();
for (let k = 0; k < 4; k++) {
  const a = inflateSync(bin);
  const b = inflateSync(txt);
  sa = (sa + a.length) % 1000000007;
  sb = (sb + b.length) % 1000000007;
}
const dt = Date.now() - t0;
const a = inflateSync(bin);
const b = inflateSync(txt);
console.log('inflate', sa, sb, sum32(a), sum32(b));
console.error('ms ' + dt);
