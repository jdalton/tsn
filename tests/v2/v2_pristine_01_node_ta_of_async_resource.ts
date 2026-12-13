// %TypedArray%.of copies its arguments in one native step when the constructor gives a typed array; AsyncResource keeps its
// context frame in a private field and calls a plain `fn` directly (the paths uuid's and p-queue's unchanged sources take).
import { AsyncLocalStorage, AsyncResource } from "node:async_hooks";

const log: string[] = [];
const conv = (n: number) => ({ valueOf() { log.push("v" + n); return n; } });
const a = Uint8Array.of(1, 258, -1, 3.9, conv(7) as unknown as number, "12" as unknown as number, undefined as unknown as number);
console.log(a.constructor.name, a.length, Array.from(a).join(","), log.join(","));
console.log(Array.from(Float64Array.of(0.5, -0, NaN, 1e300)).map((x) => Object.is(x, -0) ? "-0" : String(x)).join(","));
console.log(Array.from(Uint8ClampedArray.of(-5, 300, 1.5, 2.5)).join(","), Array.from(Int16Array.of(70000, -70000)).join(","));
console.log(Array.from(BigInt64Array.of(1n, -2n, 2n ** 64n + 5n)).join(","));
try { BigInt64Array.of(1 as unknown as bigint); } catch (e) { console.log((e as Error).constructor.name); }
try { Uint8Array.of(1n as unknown as number); } catch (e) { console.log((e as Error).constructor.name); }
const order: number[] = [];
try {
  Uint8Array.of(conv(1) as unknown as number, { valueOf() { throw new RangeError("stop"); } } as unknown as number, conv(3) as unknown as number);
} catch (e) { console.log((e as Error).message, log.slice(1).join(",")); }
class Sub extends Uint16Array {}
const s = Sub.of(1, 2, 65537);
console.log(s instanceof Sub, s.length, Array.from(s).join(","));
class Longer extends Uint8Array { constructor(n: number) { super(n + 2); } }
console.log(Array.from(Longer.of(9, 8)).join(","));
try { (Uint8Array.of as Function).call({}, 1); } catch (e) { console.log((e as Error).constructor.name); }
console.log(Uint8Array.of().length, order.length);

const als = new AsyncLocalStorage<string>();
let res!: AsyncResource;
als.run("made-here", () => { res = new AsyncResource("T"); });
console.log(als.getStore(), res.runInAsyncScope(() => als.getStore()), als.getStore());
console.log(als.run("outer", () => res.runInAsyncScope(() => als.getStore()) + "/" + als.getStore()));
console.log(res.runInAsyncScope(function (this: unknown, a: number, b: number) { return [typeof this, a + b, als.getStore()].join(" "); }, undefined, 2, 3));
console.log(res.runInAsyncScope(function (this: { k: string }) { return this.k + als.getStore(); }, { k: "this:" }));
try { res.runInAsyncScope(() => { throw new Error("thrown"); }); } catch (e) { console.log((e as Error).message, als.getStore()); }
try { res.runInAsyncScope(42 as unknown as () => void); } catch (e) { console.log((e as Error).constructor.name, als.getStore()); }
console.log(Object.keys(res).length, JSON.stringify(res), res.emitDestroy() === res);
const bound = res.bind(function (this: unknown, x: number) { return String(this) + x + als.getStore(); });
console.log(bound.call("s", 1));
const later = als.run("ctx", () => new AsyncResource("U"));
setTimeout(() => {
  console.log(als.getStore(), later.runInAsyncScope(() => als.getStore()));
  Promise.resolve().then(() => console.log(later.runInAsyncScope(async () => als.getStore()) instanceof Promise));
}, 1);
