// Several ways to create a Uint8Array, index read/write, and basic properties.
const a = new Uint8Array(4);
console.log(a.length, a.byteLength, a.byteOffset, a[0], a[3]);
a[0] = 10;
a[1] = 20;
a[2] = a[0] + a[1];
a[3] = a[2] * 2;
console.log(a[0], a[1], a[2], a[3]);

const b = new Uint8Array([5, 6, 7]);
console.log(b.length, b.join(","));

const c = new Uint8Array(b);
c[0] = 99;
console.log(b.join(","), c.join(","));

const buf = new ArrayBuffer(6);
const d = new Uint8Array(buf);
const e = new Uint8Array(buf, 2);
const f = new Uint8Array(buf, 1, 3);
d[2] = 42;
console.log(d.length, e.length, f.length, e[0], f[1], e.byteOffset, f.byteOffset);
console.log(buf.byteLength, d.buffer === buf, e.buffer === d.buffer);

const empty = new Uint8Array();
console.log(empty.length, empty.byteLength);

let total = 0;
for (let i = 0; i < a.length; i++) total += a[i];
console.log(total);
console.log(typeof a, a instanceof Uint8Array, Uint8Array.BYTES_PER_ELEMENT, a.BYTES_PER_ELEMENT);
