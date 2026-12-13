// fflate deflateSync (default level 6): compress each once for warmup (not timed, to warm up Node's JIT), then compress each once with timing. Only time the two compression calls: stderr prints `ms <milliseconds>`, stdout prints a result summary.
import { deflateSync } from './src/index.ts';
import { makeBin, makeTxt, sum32 } from './data.ts';
const bin = makeBin();
const txt = makeTxt();
deflateSync(bin);
deflateSync(txt);
const t0 = Date.now();
const a = deflateSync(bin);
const b = deflateSync(txt);
const dt = Date.now() - t0;
console.log('deflate bin', a.length, sum32(a), 'txt', b.length, sum32(b));
console.error('ms ' + dt);
