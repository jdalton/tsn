// Constant aliases of built-in constructors (fflate: const u8 = Uint8Array, u16 = Uint16Array, i32 = Int32Array)
const u8 = Uint8Array, u16 = Uint16Array, i32 = Int32Array;
const u8b = u8;
const a = new u8(4);
a[0] = 300; a[1] = 7;
const b = new u16([1, 2, 70000]);
const c = new i32(3);
c[2] = -5;
const d = new u8b(a.buffer, 1, 2);
console.log(a[0], a[1], b.length, b[2], c[2], d.length, d[0]);
function mk(n: number) { return new u8(n); }
console.log(mk(3).length);
