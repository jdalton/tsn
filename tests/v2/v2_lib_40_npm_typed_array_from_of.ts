export {};
// @noble/hashes esm/utils.js:105 (Uint8Array.from([]).toHex probe) and uuid dist/esm/v1ToV6.js:9 (Uint8Array.of(...))
const a = Uint8Array.from([1, 2, 300]);
console.log(a, typeof (a as any).toHex, typeof (Uint8Array as any).fromHex);
console.log(Uint8Array.of(1, 2, 3), Array.from({ length: 4 }, (_, i) => i.toString(16).padStart(2, "0")));
