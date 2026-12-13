export {};
// typed arrays whose class nothing tells: element reads and stores, `length`, in loops and outside
const log: string[] = [];
const any = (x: unknown) => x as any;
const kinds = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array];
const vals = [0, -0, 1, -1, 1.5, 2.5, 127, 128, 255, 256, 300, -129, 32768, 65535, 65536, 2147483647, 2147483648, 4294967295, 4294967296, 1e10, -1e10, NaN, Infinity, -Infinity, 0.1];
function fill(a: any, v: any) {
  for (let i = 0; i < a.length; i++) a[i] = v[i % v.length];
  return a;
}
function sum(a: any) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s;
}
function xor(a: any) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s ^= a[i];
  return s;
}
function count(a: any, v: any) {
  let c = 0;
  for (let i = 0; i < a.length; i++) if (a[i] === v) c++;
  return c;
}
function back(a: any) {
  let s = "";
  for (let i = a.length; i >= -1; i--) s += a[i] + ",";
  return s;
}
function copy(a: any, b: any, n: any) {
  for (let i = 0; i < n; i++) a[i] = b[i + 1];
  return a;
}
function at(a: any, i: any) { return a[i]; }
function put(a: any, i: any, v: any) { a[i] = v; return a[i]; }
for (const K of kinds) {
  const a = fill(new (any(K))(vals.length), vals);
  log.push(K.name, Array.from(a).map((x) => Object.is(x, -0) ? "-0" : String(x)).join(" "));
  log.push(String(sum(a)), String(xor(a)), String(count(a, 1)), String(count(a, NaN)), String(count(a, undefined)), back(a));
  log.push(String(at(a, 3)), String(at(a, -1)), String(at(a, 1.5)), String(at(a, 99)), String(at(a, "2")), String(at(a, NaN)), String(at(a, -0)));
  log.push(String(put(a, 2, 77.7)), String(put(a, 2, "12")), String(put(a, 2, null)), String(put(a, 2, undefined)), String(put(a, 2, { valueOf: () => 5 })), String(put(a, 99, 1)), String(put(a, -1, 1)), String(put(a, 0.5, 1)));
}
// the same functions on arrays, strings, objects, big and foreign receivers
log.push(String(sum([1, 2, 3])), String(sum(["a", "b"])), String(sum("xyz")), String(sum({ length: 2, 0: "p", 1: "q" })), String(sum([1, , 3])), String(sum([])));
log.push(String(count([1, "1", 1], 1)), String(count("aba", "a")), String(xor([5, 3, "2"])));
log.push(String(sum(new BigInt64Array(0))), String(at(new BigInt64Array([5n, -6n]), 1)), String(put(new BigUint64Array(2), 1, 7n)));
try { sum(new BigInt64Array([5n])); } catch (e) { log.push((e as Error).message); }
try { put(new BigInt64Array(1), 0, 1); } catch (e) { log.push((e as Error).constructor.name); }
try { put(new Uint8Array(1), 0, 1n); } catch (e) { log.push((e as Error).constructor.name); }
for (const x of [undefined, null]) { try { sum(x); } catch (e) { log.push((e as Error).message); } try { at(x, 0); } catch (e) { log.push((e as Error).message); } }
// receivers that change between the iterations, overlapping views, frozen arrays
function mix(xs: any[], n: number) {
  let s = 0;
  for (let i = 0; i < n; i++) { const a = xs[i % xs.length]; s += a[i % a.length]; a[0] = i; }
  return s;
}
log.push(String(mix([new Uint8Array(3), [1, 2], new Float64Array([0.5]), new Int16Array(4)], 4000)));
const buf = new ArrayBuffer(16), u8 = new Uint8Array(buf), u32 = new Uint32Array(buf), f64 = new Float64Array(buf, 8, 1);
for (let i = 0; i < 16; i++) u8[i] = i * 17;
log.push(u32.join(), String(f64[0]));
copy(u8.subarray(1), u8, 10); copy(u8, u8.subarray(2), 20);
log.push(u8.join(), u32.join());
const fr = Object.freeze([1, 2, 3]);
try { fill(fr, [9]); log.push("no error"); } catch (e) { log.push((e as Error).constructor.name, fr.join()); }
// `length` that is not the built-in one
class L extends Uint8Array { get length() { return 2; } }
log.push(String(sum(new (any(L))(5).fill(3))), String(sum(new Uint8Array(5).fill(3))));
const own = new Uint8Array(4).fill(1);
log.push(String(sum(own)));
Object.defineProperty(own, "length", { value: 3 });
log.push(String(sum(own)), String(sum(new Uint8Array(4).fill(1))));
const re = new Uint8Array(6).fill(2);
for (let t = 0; t < 3; t++) { if (t === 1) Object.setPrototypeOf(re, { length: 1 }); if (t === 2) Object.setPrototypeOf(re, Uint16Array.prototype); log.push(String(sum(re))); }
log.push(String(sum(new DataView(new ArrayBuffer(3)))));
const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), "length")!;
Object.defineProperty(Object.getPrototypeOf(Uint8Array.prototype), "length", { get(this: any) { return Math.min(2, d.get!.call(this)); }, configurable: true });
log.push(String(sum(new Uint8Array(9).fill(1))), String(sum(new Float32Array([1]))));
Object.defineProperty(Object.getPrototypeOf(Uint8Array.prototype), "length", d);
log.push(String(sum(new Uint8Array(9).fill(1))));
// arrays that grow or shrink in the loop
function grow(a: any) { let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (a.length < 50) a.push(i); if (i === 40) a.length = 45; } return s; }
log.push(String(grow([1])));
// `this`
class Box { [i: number]: any; length = 0; sum(this: any) { let s = 0; for (let i = 0; i < this.length; i++) s += this[i]; return s; } }
const sm = Box.prototype.sum;
log.push(String(sm.call(new Uint16Array([7, 8]))), String(sm.call([4, 5])), String(sm.call("ab")), String(new Box().sum()));
console.log(log.join("\n"));
