// Array.from(typed array, f); Uint8Array.prototype.slice.call(buffer, …) uses Uint8Array's slice (a copy, not a Buffer view) — @msgpack/msgpack.
const b = new Uint8Array([1, 2, 255]);
console.log(Array.from(b).join());
console.log(Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(" "));
const c = Uint8Array.prototype.slice.call(b, 1, 3);
console.log(c.length, c[0]);
for (const x of b) console.log(x);
const buf = Buffer.from([7, 8, 9]);
const copy = Uint8Array.prototype.slice.call(buf, 0, 2);
const view = buf.slice(0, 2);
buf[0] = 100;
console.log(copy[0], view[0], copy instanceof Buffer, copy.length);
