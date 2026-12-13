export {};
const u = new Uint8Array([104, 105, 33]);
console.log(Object.keys(u), JSON.stringify(u), Object.entries(u));
for (const k in u) console.log("k", k);
console.log(JSON.stringify({ a: new Float64Array([1.5]) }), Object.keys(Buffer.from("ab")));
console.log(0 in u, 3 in u, "length" in u, "1" in new DataView(new ArrayBuffer(4)));
