// sha1 from @noble/hashes 1.8.0 (src/ is a copy of tsnative/upstream/t-noble/src): compute once over 32 MiB of data.
// First compute once over 1 MiB for warmup (not timed, to warm up Node's JIT). stderr prints `ms <milliseconds>` (only the timed run), stdout prints a summary.
import { sha1 } from './src/legacy.ts';
import { bytesToHex } from './src/utils.ts';
const N = 32 * 1024 * 1024;
const data = new Uint8Array(N);
let x = 12345;
for (let i = 0; i < N; i++) {
  x = (x * 48271) % 2147483647; // Product < 2^53, all three sides produce the same result
  data[i] = x & 255;
}
sha1(data.subarray(0, 1024 * 1024));
const t0 = Date.now();
const h = sha1(data);
const dt = Date.now() - t0;
console.log('sha1', bytesToHex(h));
console.error('ms ' + dt);
