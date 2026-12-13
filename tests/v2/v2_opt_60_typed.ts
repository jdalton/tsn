// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// Typed arrays the compiler knows by their class: elements of every kind, at every index, whatever is written to them.
const log: string[] = [];
function att(tag: string, f: () => any): void { let s: string; try { s = String(f()); } catch (e) { s = "!" + (e as Error).name + ":" + (e as Error).message; } log.push(tag + "=" + s); }
const i8 = new Int8Array(4), u8 = new Uint8Array(4), u8c = new Uint8ClampedArray(4), i16 = new Int16Array(4), u16 = new Uint16Array(4), i32 = new Int32Array(4), u32 = new Uint32Array(4), f32 = new Float32Array(4), f64 = new Float64Array(4), b64 = new BigInt64Array(4), bu64 = new BigUint64Array(4);
const vals = [0, -0, 1, -1, 1.5, 2.5, -1.5, 127, 128, 255, 256, 300, 32768, 65536, 2147483647, 2147483648, 4294967295, 4294967296, -2147483649, 1e10, 1e20, -1e20, 1e300, NaN, Infinity, -Infinity, 16777217, 0.1];
for (const v of vals) {
  for (let i = 0; i < 4; i++) { i8[i] = v; u8[i] = v; u8c[i] = v; i16[i] = v; u16[i] = v; i32[i] = v; u32[i] = v; f32[i] = v; f64[i] = v; }
  let s = ""; for (let i = 3; i < 5; i++) s += [i8[i], u8[i], u8c[i], i16[i], u16[i], i32[i], u32[i], f32[i], f64[i]].join() + ";";
  log.push(s, String(Object.is(f64[0], -0)) + Object.is(i32[0], -0));
}
// sums of elements: all in bounds, then past the end (undefined, NaN)
let sum = 0; for (let i = 0; i < 4; i++) { u32[i] = 4294967290 + i; i32[i] = -5 * i; u8[i] = 250 + i; f64[i] = i / 3; }
for (let i = 0; i < 4; i++) sum += u32[i] + i32[i] + u8[i] + f64[i]; log.push(String(sum), String(u32[0] + u32[1]), String(u32[3] | 0), String(u32[3] >>> 0), String(u32[2] ^ i32[1]), String(u8[0] << 25), String(i32[3] * u32[3]));
for (let i = 2; i < 7; i++) log.push(String(u32[i] + 1), String(u32[i]), String(u8[i] | 0), String(i32[i] === undefined), typeof f64[i]);
for (let i = -3; i < 1; i++) log.push(String(u8[i]), String(u8[i] * 2));
// indices that are not integers, and keys that are strings
for (const k of [0.5, -0, NaN, Infinity, 1e10, 4294967295, 2 ** 53, -1]) { u32[k] = 77; log.push(k + ":" + u32[k]); }
const anyu: any = u32; log.push(String(anyu["1"]), String(anyu["01"]), String(anyu["-0"]), String(anyu["1.5"]), String(anyu["4"]), String(anyu.NaN), String(anyu.length), String(anyu["length"])); anyu["1"] = 5; anyu["01"] = 6; anyu["9"] = 7; log.push(Object.keys(anyu).join(), String(u32[1]));
// values that are not numbers
const dyn: any[] = ["7", "x", true, null, undefined, { valueOf() { log.push("valueOf"); return 9; } }, [3], "", "0x10", Symbol("s"), 5n, { toString() { return "12"; } }, { valueOf() { throw new RangeError("vo"); } }];
for (const d of dyn) { att("u8", () => { (u8 as any)[1] = d; return u8[1]; }); att("f64", () => { (f64 as any)[1] = d; return f64[1]; }); att("past", () => { (u8 as any)[99] = d; return u8[99]; }); att("b64", () => { (b64 as any)[1] = d; return b64[1]; }); }
b64[0] = 2n ** 63n; bu64[0] = -1n; log.push(String(b64[0]), String(bu64[0]), String(b64[0] + 1n), String(bu64[7]), typeof b64[1]); att("mix", () => (b64[0] as any) + 1);
// the view changes under the index: shared buffers, valueOf that writes, subarray
const buf = new ArrayBuffer(16), a1 = new Uint8Array(buf), a2 = new Uint32Array(buf, 4, 2), a3 = new Float64Array(buf);
a2[0] = 0x01020304; a1[4] = 255; log.push(a1.join(), String(a2[0]), String(a3[0]), String(a2[2]), String(a3[2])); a3[1] = NaN; a1[15] = 255; log.push(String(a3[1]), String(a3[1] + 1), [...a1].join());
att("canonical NaN", () => { const w = new Uint32Array(2), d = new Float64Array(w.buffer), f = new Float32Array(w.buffer); w[0] = 0x12345678; w[1] = 0xfff9abcd; const x = d[0]; const o = { x }; w[0] = 0xffc12345; const y = f[0]; return [x, o.x, typeof x, y, typeof y, x === x, [x, y].map(String).join()].join(); });
// what a constructor takes, and how it fails
att("len", () => new Uint8Array(3).length); att("neg", () => new Uint8Array(-1)); att("arr", () => new Uint16Array([1, 70000, "3" as any, {} as any]).join()); att("set", () => new Uint8Array(new Set([1, 2, 3]) as any).join()); att("gen", () => new Int16Array((function* () { yield 1; yield -2; })() as any).join()); att("ta", () => new Uint8Array(new Float64Array([1.9, 257, -1])).join()); att("buf", () => new Uint16Array(new ArrayBuffer(8), 2, 2).length); att("misaligned", () => new Uint32Array(new ArrayBuffer(8), 1)); att("like", () => new Uint8Array({ length: 2, 0: 5, 1: 6 } as any).join()); att("none", () => new (Uint8Array as any)().length); att("obj", () => new Uint8Array({} as any).length); att("iter throws", () => new Uint8Array({ [Symbol.iterator]() { throw new SyntaxError("it"); } } as any));
// subclasses, species, other ways to make one
class Sub extends Uint8Array { extra = 1; constructor(n: number) { super(n); this[0] = 300; } get dbl(): number { return this[0] * 2; } }
const sb = new Sub(3); sb[1] = 511; log.push(sb.join(), String(sb.dbl), String(sb.extra), String(sb instanceof Uint8Array), sb.constructor.name, sb.subarray(1).constructor.name);
class Sub2 extends Sub { } const sb2 = new Sub2(2); log.push(sb2.join(), sb2.constructor.name, String(sb2[0] + sb2[5]));
const rc: any = Reflect.construct(Uint16Array, [2], Int8Array); rc[0] = 70000; log.push(rc.join !== undefined ? String(rc[0]) : "", String(rc instanceof Int8Array), String(rc instanceof Uint16Array));
log.push(Uint32Array.from([1, 2, 3], (x) => x * 2).join(), Uint8Array.of(1, 257).join(), u8.map((x) => x + 1).join(), u8.filter((x) => x > 200).join(), u8.slice(1, 3).join(), [...u8.entries()].join(";"));
function fill(t: Uint32Array | Uint8Array, n: number): number { let s = 0; for (let i = 0; i < n; i++) { t[i] = i * 100; s += t[i]; } return s; }
log.push(String(fill(new Uint32Array(5), 5)), String(fill(new Uint8Array(5), 5)), String(fill(new Uint8Array(5), 7)));
let maybe: Uint32Array | undefined; function rd(i: number): any { return maybe![i]; } att("undef", () => rd(0)); maybe = new Uint32Array(2); maybe[1] = 9; att("def", () => rd(1) + rd(2)); att("undef w", () => { maybe = undefined; maybe![0] = 1; });
log.push(Object.prototype.toString.call(u32), Uint32Array.name, String(Uint32Array.length), Object.getPrototypeOf(Uint32Array).name, String(Uint32Array.BYTES_PER_ELEMENT), String(u8 instanceof Object.getPrototypeOf(Uint8Array)));
Object.setPrototypeOf(Float32Array, class X { constructor() { log.push("never"); } }); log.push(String(new Float32Array(2)[0]));
function hash(d: Uint8Array): number { const w = new Uint32Array(16); let h = 0x811c9dc5; for (let i = 0; i < d.length; i++) { w[i & 15] = (w[i & 15] << 8) | d[i]; h = Math.imul(h ^ w[i & 15], 16777619); h = (h << 7) | (h >>> 25); } return h >>> 0; }
const data = new Uint8Array(500); for (let i = 0; i < 500; i++) data[i] = i * 7; log.push(String(hash(data)));
console.log(log.join("\n"));
