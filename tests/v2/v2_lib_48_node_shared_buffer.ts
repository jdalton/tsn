export {};
// SharedArrayBuffer with single-agent semantics, typed arrays / DataView over it, Atomics on shared arrays
import * as util from "node:util";
const log = (...a: unknown[]) => console.log(...a);
const sab = new SharedArrayBuffer(16);
log(sab.byteLength, (sab as any).growable, (sab as any).maxByteLength, sab instanceof SharedArrayBuffer, sab instanceof ArrayBuffer);
log(Object.prototype.toString.call(sab), util.types.isSharedArrayBuffer(sab), util.types.isArrayBuffer(sab), util.types.isAnyArrayBuffer(sab));
log(util.types.isSharedArrayBuffer(new ArrayBuffer(1)), util.types.isArrayBuffer(new ArrayBuffer(1)));
const i32 = new Int32Array(sab);
const u8 = new Uint8Array(sab, 4, 4);
i32[1] = 0x01020304;
log(i32.length, u8, i32.buffer === sab, new DataView(sab).getInt32(4, true));
log(Atomics.add(i32, 0, 5), Atomics.load(i32, 0), Atomics.compareExchange(i32, 0, 5, 9), i32[0], Atomics.exchange(i32, 0, 1), Atomics.sub(i32, 0, 1));
log(Atomics.wait(i32, 0, 42), Atomics.wait(i32, 0, 0, 5), Atomics.notify(i32, 0), Atomics.notify(i32, 0, 3));
const wa = (Atomics as any).waitAsync(i32, 0, 1);
log(wa);
const wb = (Atomics as any).waitAsync(i32, 0, 0, 0);
log(wb);
const wc = (Atomics as any).waitAsync(i32, 0, 0, 10);
log(wc.async, typeof wc.value.then);
wc.value.then((v: string) => log("async wait:", v));
const s2 = sab.slice(4, 8);
log(s2.byteLength, new Uint8Array(s2), s2 instanceof SharedArrayBuffer);
log(sab);
try { Atomics.wait(new Int32Array(4), 0, 0, 0); } catch (e) { log((e as Error).message); }
try { (ArrayBuffer.prototype as any).slice.call(sab, 0); } catch (e) { log((e as Error).name); }
const big = new BigInt64Array(new SharedArrayBuffer(16));
log(Atomics.add(big, 1, 7n), Atomics.wait(big, 1, 7n, 1), Atomics.wait(big, 1, 8n));
