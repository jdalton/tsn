// Typed array .of(...), and several sources for .from(...).
// Test each element type: integer types take the low bits (modulo 2 to the width), Uint8ClampedArray clamps to 0..255 and rounds half to even,
// floating-point types round to that width; no arguments gives an empty array; NaN becomes 0.

const u8 = Uint8Array.of(1, 2, 3);
console.log(u8.length, u8[0], u8[1], u8[2]);
console.log(Uint8Array.of().length);
console.log(String(Uint8Array.of(1.7, -1, 300, NaN)));
console.log(String(Int8Array.of(200, -200)));
console.log(String(Uint8ClampedArray.of(300, -5, 1.5, 2.5, 2.6, 1.1)));
console.log(String(Uint16Array.of(70000, -1)));
console.log(String(Int16Array.of(-70000, 70000)));
console.log(String(Uint32Array.of(-1, 2.5)));
console.log(String(Int32Array.of(4294967301, -2147483649)));
console.log(String(Float32Array.of(1 / 3, 1, -0)));
console.log(String(Float64Array.of(1 / 3, 2.5)));
console.log(Float64Array.of(0.1 + 0.2)[0] === 0.30000000000000004);

// The two BigInt ones.
const b = BigInt64Array.of(1n, -2n, 2n ** 63n);
console.log(b.length, String(b[0]), String(b[1]), String(b[2]));
console.log(String(BigUint64Array.of(-1n, 2n ** 64n + 3n)));

// Arguments are evaluated in order, and each argument is evaluated only once.
let calls = 0;
const next = (): number => {
  calls++;
  return calls;
};
const seq = Uint8Array.of(next(), next(), next());
console.log(seq[0], seq[1], seq[2], calls);

// .from: arrays, typed arrays, with a mapping function, Set, an array split from a string.
console.log(String(Uint8Array.from([300, -1, 1.7])));
console.log(String(Uint8Array.from(new Uint8Array([3, 4]))));
console.log(String(Int32Array.from([-1, 2], (v) => v * 2)));
console.log(String(Uint8Array.from(new Set([1, 2, 3]))));
console.log(String(Uint32Array.from("123".split("").map((s) => Number(s)))));
console.log(String(Uint8Array.from([1, 2, 3], (v) => (v > 1 ? 1 : 0))));
console.log(Uint8Array.from([1, 2]).length);
// The result of from is not the same memory as the original.
const src = new Uint8Array([9]);
const copy = Uint8Array.from(src);
copy[0] = 1;
console.log(src[0], copy[0]);
