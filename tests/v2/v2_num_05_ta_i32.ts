// A typed array's element whose only uses are bitwise operands is read as an int32 (IPred::TaI32, predict_pspec.rs
// int_charcodes): every element kind, values past int32, past the end (undefined: 0), NaN / Infinity of float kinds, and a
// receiver that is not the predicted typed array (the generic read, then ToInt32).
export {};
function bits(t: any, n: number): number {
  let h = 0;
  for (let i = 0; i < n; i++) h = (h * 31 + ((t[i] >>> 0) ^ (t[i] << 3) ^ (t[i] & 0xff))) | 0;
  return h;
}
function test(c: number, b: Uint32Array): boolean {
  return c >= 0x80 || ((b[c >>> 5] >>> c) & 1) === 1;
}
const vals = [0, 1, -1, 127, 128, 255, 256, -129, 32767, 32768, -32769, 65535, 65536, 2147483647, 2147483648, -2147483649, 4294967295, 4294967296, 1.5, -1.5, 2.5e9, -2.5e9, 1e20, 2 ** 53 + 2, NaN, Infinity, -Infinity, -0];
const kinds: any[] = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array];
for (const K of kinds) {
  const t = new K(vals.length);
  for (let i = 0; i < vals.length; i++) t[i] = vals[i];
  // past the end too: undefined is 0
  console.log(K.name, bits(t, vals.length), bits(t, vals.length + 3));
}
function f64only(t: Float64Array, n: number): number {
  let h = 0;
  for (let i = 0; i < n; i++) h = (h + (t[i] | 0)) | 0;
  return h;
}
const f = new Float64Array(vals);
console.log("f64", f64only(f, vals.length), f64only(f, vals.length + 2));
// the same function on something else: a plain array, an object with valueOf in it
console.log("plain", bits([1, -1, 2 ** 32 + 7, "12", null, undefined, true], 8));
let calls = 0;
console.log("valueOf", bits([{ valueOf() { calls++; return 5; } }], 1), calls);
const bitset = new Uint32Array(4);
for (const c of [9, 10, 13, 32, 34, 38, 39, 60, 62, 127]) bitset[c >>> 5] |= 1 << c;
let n = 0;
for (let c = 0; c < 200; c++) if (test(c, bitset)) n++;
console.log("bitset", n, bitset[0], bitset[1], bitset[2], bitset[3]);
// one element at a time (no loop over the array): each kind's read site on its own
function g8(t: Float64Array, k: number): number { return (t[k] | 0) ^ (t[k] >>> 1); }
function g4(t: Float32Array, k: number): number { return t[k] & 0xffff; }
function gi(t: Int16Array, k: number): number { return t[k] << 16; }
const f4 = new Float32Array(vals);
const i16 = new Int16Array(vals);
let acc = "";
for (let k = 0; k < 30; k++) acc += g8(f, k) + "," + g4(f4, k) + "," + gi(i16, k) + ";";
console.log(acc);
