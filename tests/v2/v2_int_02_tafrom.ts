// new %TypedArray%(array): number elements are stored directly; anything else goes through ToNumber from that index on
function show(name: string, t: ArrayLike<number>): void {
  const out: number[] = [];
  for (let i = 0; i < t.length; i++) out.push(t[i]);
  console.log(name, t.length, out.join(","));
}
show("u8", new Uint8Array([1, 2.7, -1, 300, NaN, 255, 256, -0]));
show("u8c", new Uint8ClampedArray([1, 2.5, 3.5, -1, 300, NaN, Infinity]));
show("i8", new Int8Array([127, 128, -129, 1e10]));
show("i16", new Int16Array([32767, 32768, -32769, 0.9]));
show("u16", new Uint16Array([65535, 65536, -1]));
show("i32", new Int32Array([2147483647, 2147483648, -2147483649, 4294967296 + 5]));
show("u32", new Uint32Array([4294967295, 4294967296, -1, 1.9]));
show("f32", new Float32Array([1.5, 0.1, 1e40, -1e-50]));
show("f64", new Float64Array([1.5, 0.1, NaN, -0]));
// mixed: numbers first, then values with ToNumber (a string, an object with valueOf that changes the source, null, undefined)
const src: any[] = [7, 8, "9", { valueOf() { src[5] = 42; return 10; } }, null, undefined, true, 11];
show("mixed", new Uint8Array(src));
// a hole reads through the prototype chain: undefined → 0 (NaN in a float array)
const holes: number[] = [1, 2, 3];
delete (holes as any)[1];
show("holes", new Uint8Array(holes));
show("holesf", new Float64Array(holes));
// doubles and int32 elements kinds, a grown array, an empty one
const grown: number[] = [];
for (let i = 0; i < 40; i++) grown.push(i * 7 - 100);
show("grown", new Int8Array(grown));
grown.push(0.5);
show("grownd", new Float32Array(grown.slice(36)));
show("empty", new Uint8Array([]));
let acc = 0;
for (let i = 0; i < 2000; i++) {
  let v: number;
  const b = new Uint8Array([(v = (i * 2654435761) >>> 0) >>> 24, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff, v / 0x100 & 0xff]);
  acc = (acc + b[0] + b[1] * 3 + b[2] * 5 + b[3] * 7 + b[4]) % 1000003;
}
console.log("acc", acc);
