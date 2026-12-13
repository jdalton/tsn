export {};
// ToInt32 of constants and of values: out of range, the limits of int64, NaN, infinities, -0, fractions
const xs = [NaN, Infinity, -Infinity, 1e20, -1e20, 1e21, -1e21, 2 ** 63, -(2 ** 63), 2 ** 63 - 1024, 2 ** 53, 2 ** 32 + 5, -(2 ** 31), 2 ** 31, 4294967295, -0, 1.9, -1.9, 2 ** 64 + 4096 * 3, 5e-324];
console.log(xs.map((x) => x | 0).join(" "));
console.log(xs.map((x) => x >>> 0).join(" "));
console.log(xs.map((x) => ~x).join(" "));
console.log(NaN | 0, Infinity | 0, -Infinity | 0, 1e20 | 0, -1e20 | 0, 1e21 | 0, (2 ** 63) | 0, -(2 ** 63) | 0, (2 ** 63 - 1024) | 0, (2 ** 64 + 4096 * 3) | 0);
console.log(Infinity >>> 0, 1e20 >>> 0, -1e20 >>> 0, ~Infinity, ~1e20, 1 << 1e20, 1e20 >> 3, 1e20 ^ 1, Infinity & 255);
const i8 = new Int8Array(4), u8 = new Uint8Array(4), u32 = new Uint32Array(4), c8 = new Uint8ClampedArray(4);
for (const a of [i8, u8, u32, c8]) { a[0] = 1e20; a[1] = Infinity; a[2] = -Infinity; a[3] = NaN; }
i8[0] = 1e20; u8[1] = Infinity; u32[2] = -Infinity; c8[3] = NaN;
console.log(i8.join(" "), u8.join(" "), u32.join(" "), c8.join(" "));
// == < <= ~ where nothing is known of the operands
function ops(a: any, b: any): string { return [a == b, a != b, a < b, a <= b, a > b, a >= b].map((x) => (x ? 1 : 0)).join("") ; }
function inv(a: any): any { return ~a; }
const vs: any[] = [0, -0, 1, NaN, Infinity, "1", "a", "", null, undefined, true, false, 10n, { valueOf: () => 1 }, [2], "10"];
let out = "";
for (const a of vs) for (const b of vs) out += ops(a, b) + " ";
console.log(out);
console.log(vs.map((v) => String(inv(v))).join(" "));
