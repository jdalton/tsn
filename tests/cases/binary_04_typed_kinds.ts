// Various typed arrays: element width and conversion on write.
const i8 = new Int8Array(5);
i8[0] = 127; i8[1] = 128; i8[2] = -129; i8[3] = 255; i8[4] = 1e20;
console.log(i8.join(" "), i8.BYTES_PER_ELEMENT, i8.byteLength);

const u16 = new Uint16Array(4);
u16[0] = 65535; u16[1] = 65536; u16[2] = -1; u16[3] = 70000.9;
console.log(u16.join(" "), u16.BYTES_PER_ELEMENT, u16.byteLength);

const i16 = new Int16Array(4);
i16[0] = 32767; i16[1] = 32768; i16[2] = -32769; i16[3] = 40000;
console.log(i16.join(" "));

const u32 = new Uint32Array(4);
u32[0] = 4294967295; u32[1] = 4294967296; u32[2] = -1; u32[3] = 1e20;
console.log(u32.join(" "), u32.byteLength);

const i32 = new Int32Array(4);
i32[0] = 2147483647; i32[1] = 2147483648; i32[2] = -2147483649; i32[3] = 1e20;
console.log(i32.join(" "));

const f32 = new Float32Array(6);
f32[0] = 1.1; f32[1] = 0.1 + 0.2; f32[2] = 1e40; f32[3] = -1e-50; f32[4] = 16777217; f32[5] = NaN;
console.log(f32.join(" "));
console.log(f32[0] === 1.1, f32[0] === Math.fround(1.1), f32[4]);

const f64 = new Float64Array(4);
f64[0] = 1.1; f64[1] = 0.1 + 0.2; f64[2] = 1e308 * 10; f64[3] = -0;
console.log(f64.join(" "), f64[0] === 1.1, 1 / f64[3]);

console.log(Int8Array.BYTES_PER_ELEMENT, Uint8ClampedArray.BYTES_PER_ELEMENT, Int16Array.BYTES_PER_ELEMENT, Uint16Array.BYTES_PER_ELEMENT, Int32Array.BYTES_PER_ELEMENT, Uint32Array.BYTES_PER_ELEMENT, Float32Array.BYTES_PER_ELEMENT, Float64Array.BYTES_PER_ELEMENT);
// Converting from one kind to another: by element value, not by copying bytes.
const src = new Float32Array([1.5, -1, 256, 300.7, 3e9]);
console.log(new Uint8Array(src).join(" "), new Int16Array(src).join(" "), new Int32Array(src).join(" "));
console.log(new Float64Array(new Int8Array([-1, 2])).join(" "), new Int8Array(new Uint8Array([200, 100])).join(" "));
console.log(new Uint16Array([1, 2, 3]).length, new Int32Array(3).length, new Float64Array([0.5]).length);
