export {};
// %TypedArray%.from / .of
console.log(Uint8Array.from({ length: 2, 0: 5 } as any), Uint8Array.from("12" as any), Float64Array.from(new Set([1.5, 2])));
console.log(Int16Array.of(1, -2, 70000), Uint8ClampedArray.of(300, -5, 1.5), Float32Array.of());
console.log(Uint8Array.from([1, 2], function (this: any, v: number, i: number) { return v * 10 + i + this.k; }, { k: 100 }));
console.log(Int32Array.from([1, 2, 3], (v) => v * v), Uint32Array.from(new Map([[1, 2]]).keys()));
const t = Int8Array.from([1, 2]);
console.log(t instanceof Int8Array, Object.getPrototypeOf(t) === Int8Array.prototype, t.length);
class My extends Uint16Array {}
const m = My.of(7, 8);
console.log(m instanceof My, m);
function err(f: () => unknown): void { try { f(); console.log("no throw"); } catch (e) { console.log((e as Error).constructor.name, (e as Error).message); } }
err(() => Uint8Array.from.call({} as any, [1]));
err(() => Uint8Array.from([1], 5 as any));
err(() => Uint8Array.of.call(5 as any, 1));
err(() => Uint8Array.from(null as any));
err(() => Uint8Array.from(undefined as any));
