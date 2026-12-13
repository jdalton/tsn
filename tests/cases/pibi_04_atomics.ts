// Atomics on an integer typed array (pi's codemode/src/runtime/worker.ts: `shouldInterrupt: () => Atomics.load(interrupt, 0) !== 0`)
// (tsn has no SharedArrayBuffer: the operations on an ordinary buffer are the same single-agent read-modify-writes)
const i32 = new Int32Array(4);
console.log(Atomics.load(i32, 0), Atomics.store(i32, 0, 5), Atomics.load(i32, 0));
console.log(Atomics.add(i32, 0, 3), Atomics.sub(i32, 0, 1), Atomics.load(i32, 0));
console.log(Atomics.exchange(i32, 1, 9), Atomics.compareExchange(i32, 1, 9, 4), Atomics.compareExchange(i32, 1, 7, 1), i32[1]);
console.log(Atomics.and(i32, 1, 6), Atomics.or(i32, 1, 1), Atomics.xor(i32, 1, 3), i32[1]);
const shouldInterrupt = () => Atomics.load(i32, 2) !== 0;
console.log(shouldInterrupt());
Atomics.store(i32, 2, 1);
console.log(shouldInterrupt(), Atomics.isLockFree(4), Atomics.store(i32, 3, 2 ** 31 + 5), i32[3]);
const u8 = new Uint8Array(4);
console.log(Atomics.add(u8, 0, 250), Atomics.add(u8, 0, 10), u8[0], Atomics.sub(new Int8Array(1), 0, 129), Atomics.load(i32, 1.7));
try {
  Atomics.load(i32, 4);
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
