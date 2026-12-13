// BigInt64Array / BigUint64Array, 64-bit reads/writes on DataView.
const s = new BigInt64Array(4);
s[0] = 1n;
s[1] = -1n;
s[2] = 2n ** 63n - 1n;
s[3] = 2n ** 63n;
console.log(s[0], s[1], s[2], s[3], s.length, s.byteLength, s.BYTES_PER_ELEMENT);
const u = new BigUint64Array(s.buffer);
console.log(u[0], u[1], u[2], u[3]);
u[0] = 2n ** 64n + 5n;
u[1] = -2n;
console.log(u[0], u[1], s[0], s[1]);
console.log(s.join(","), u.join(" "));
// Out of bounds.
console.log(s[4], s[-1], s[4] === undefined);
s[9] = 5n;
console.log(s.length);
let sum = 0n;
for (const x of new BigInt64Array([10n, 20n, -5n])) sum += x;
console.log(sum, [...new BigUint64Array([1n, 2n])].length, Array.from(new BigInt64Array([7n]))[0]);
// Shared buffer: view a 64-bit number byte by byte.
const one = new BigUint64Array([0x0102030405060708n]);
console.log(new Uint8Array(one.buffer).join(","), new Uint32Array(one.buffer).join(","));
const sub = u.subarray(1, 3);
sub[0] = 99n;
console.log(u[1], sub.length, sub.byteOffset, u.slice(2).length);
// DataView
const dv = new DataView(new ArrayBuffer(16));
dv.setBigInt64(0, -2n);
dv.setBigUint64(8, 2n ** 64n - 3n, true);
console.log(dv.getBigInt64(0), dv.getBigUint64(0), dv.getBigInt64(8, true), dv.getBigUint64(8, true), dv.getBigUint64(8));
dv.setBigInt64(0, 2n ** 70n + 1n);
console.log(dv.getBigInt64(0), dv.getUint8(7), dv.getUint32(0));
try {
  dv.getBigInt64(9);
} catch (e) {
  console.log(e instanceof RangeError, (e as Error).message);
}
// Split a nanosecond timestamp into two 32-bit halves.
function split(ns: bigint): number[] {
  const b = new BigUint64Array([ns]);
  const w = new Uint32Array(b.buffer);
  return [w[1], w[0]];
}
console.log(split(1733212345678901234n).join(" "), split(0n).join(" "), split(2n ** 64n - 1n).join(" "));
console.log(typeof s[0], s instanceof BigInt64Array, u instanceof BigUint64Array);
