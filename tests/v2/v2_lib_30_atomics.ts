export {};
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
function err(f: () => unknown): void { try { console.log(f()); } catch (e) { console.log((e as Error).constructor.name, (e as Error).message); } }
err(() => Atomics.load(new Float64Array(2) as any, 0));
err(() => Atomics.load([1] as any, 0));
err(() => Atomics.load(new Uint8ClampedArray(1) as any, 0));
err(() => Atomics.load(new Int32Array(2), 5));
err(() => Atomics.load(new Int32Array(2), -1));
err(() => Atomics.wait(new Int32Array(2), 0, 0));
err(() => Atomics.wait(new Uint8Array(2) as any, 0, 0));
err(() => Atomics.notify(new Int32Array(2), 0));
err(() => Atomics.store(new Int32Array(2), 0, "7" as any));
err(() => Atomics.store(new Uint8Array(2), 0, 300));
err(() => Atomics.store(new Int32Array(2), 0, 1.7));
err(() => Object.is(Atomics.store(new Int32Array(2), 0, -0), 0));
const b = new BigInt64Array(2);
err(() => Atomics.add(b, 0, 5n));
err(() => Atomics.sub(b, 0, 2n ** 64n));
err(() => [Atomics.load(b, 0), Atomics.compareExchange(b, 0, 5n, 9n), b[0]]);
const u = new Uint8Array(1); u[0] = 1;
err(() => [Atomics.compareExchange(u, 0, 257, 300), u[0]]);
err(() => [Atomics.and(new Uint32Array([0xffffffff]), 0, 0x0f0f0f0f), Atomics.xor(new Uint32Array([1]), 0, -1)]);
console.log(Object.prototype.toString.call(Atomics), Object.keys(Atomics), Atomics.isLockFree(3), Atomics.load.name);
console.log(Atomics);
// inspect shows a @@toStringTag that is not an own enumerable property and differs from the constructor name
class T1 { get [Symbol.toStringTag]() { return "Tagged"; } x = 1; }
class T2 { get [Symbol.toStringTag]() { return "T2"; } }
const o1 = { [Symbol.toStringTag]: "Own" };
const o2 = Object.defineProperty({ a: 1 }, Symbol.toStringTag, { value: "Hidden" });
const o3 = Object.create(null); Object.defineProperty(o3, Symbol.toStringTag, { value: "NP" });
console.log(new T1(), new T2(), o1, o2, o3, [new T1()], { nested: Atomics });
