// TextEncoder.encodeInto: stop when a full code point doesn't fit; read counts UTF-16 code units, written counts bytes
const te = new TextEncoder();
const buf = new Uint8Array(8);
const r1 = te.encodeInto("héllo😀", buf);
console.log(r1.read, r1.written, Array.from(buf).join(","));
const big = new Uint8Array(16);
const r2 = te.encodeInto("a😀b\uD800c", big.subarray(2));
console.log(r2.read, r2.written, Array.from(big).join(","));
te.encodeInto("xyz", big);
console.log(big[0], big[1], big[2], te.encodeInto("", big).written);
