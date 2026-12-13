export {};
// typed arrays: integer-indexed [[HasProperty]] / own keys / descriptors, and CreateListFromArrayLike (apply)
const u = new Uint8Array([104, 105]);
console.log(JSON.stringify(String.fromCharCode.apply(null, u as any)), Math.max.apply(null, u as any));
const f = (...a: unknown[]) => a.length + ":" + a.join(",");
console.log(f.apply(null, u as any), f.apply(null, { length: 2, 0: "x" } as any), f.apply(null, new Int16Array([-1, 2]) as any));
console.log(0 in u, 1 in u, 2 in u, "0" in u, -1 in u, "-0" in u, "length" in u, 1.5 in u, "01" in u, "map" in u, Symbol.iterator in u);
console.log(Reflect.has(u, 0), Reflect.has(u, 5), Object.keys(u), Object.values(u), Object.entries(new Float32Array([0.5])));
console.log(Object.hasOwn(u, 1), Object.hasOwn(u, 2), u.hasOwnProperty(1), u.hasOwnProperty("length"), u.propertyIsEnumerable(0));
console.log(Object.getOwnPropertyDescriptor(u, 1), Object.getOwnPropertyDescriptor(u, 9), Object.getOwnPropertyDescriptor(new BigInt64Array([5n]), 0));
const keys: string[] = []; for (const k in u) keys.push(k); console.log(keys);
console.log({ ...new Uint8Array([7, 8]) }, Object.assign({}, new Uint8Array([9])));
// numeric keys that are not valid indices are never ordinary properties of a typed array
const w = new Uint8Array([10, 20, 30]) as any;
w[-1] = 2; w[1.5] = 3; w[NaN] = 4; w[1e10] = 5; w[3] = 1;
console.log(w[-1], w[1.5], w[NaN], w[1e10], w[3], Object.keys(w), w.length);
function err(f: () => unknown): void { try { console.log(f()); } catch (e) { console.log((e as Error).constructor.name, (e as Error).message); } }
err(() => new ArrayBuffer(-5));
err(() => new ArrayBuffer(2 ** 53));
