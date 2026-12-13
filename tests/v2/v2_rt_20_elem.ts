// Element reads and .length at sites of unknown receiver (rt/tsn2_elem.h): arrays in range inline; holes (the prototype's
// element), out of range, fractional / negative / -0 indices, strings, typed arrays, objects with numeric keys, getters.
function at(o: any, i: any): any { return o[i]; }
function atn(o: any, i: number): any { return o[i]; }
function len(o: any): any { return o.length; }

const arr: any[] = [10, "x", null, undefined, 3.5];
const holey: any[] = [1, , 3];
(Array.prototype as any)[1] = "proto";
const outs: string[] = [];
for (const i of [0, 1, 2, 3, 4, 5, -1, 0.5, -0, "1", "length", NaN]) outs.push(String(at(arr, i)) + "/" + String(atn(arr, i as any)));
outs.push(String(at(holey, 1)), String(atn(holey, 1)), String(at(holey, 2)));
delete (Array.prototype as any)[1];
outs.push(String(at(holey, 1)));
console.log(outs.join(" "));

const s = "héllo";
console.log(at(s, 1), atn(s, 4), at(s, 9), atn(s, -1), len(s), len(""), len("a" + s));
const ta = new Uint8Array([7, 8, 9]);
const f64 = new Float64Array([1.5, -2]);
console.log(atn(ta, 1), at(ta, 2), atn(ta, 3), atn(f64, 0), at(f64, 1), len(ta), len(f64));
const obj: any = { 0: "zero", 1.5: "frac", length: 42 };
console.log(atn(obj, 0), at(obj, 1.5), atn(obj, 2), len(obj));
const g = { get length() { return "got"; } };
console.log(len(g), len([]), len([1, 2, 3]), len(function (a: any, b: any) { return a + b; }));
const big: number[] = [];
for (let i = 0; i < 1000; i++) big[i] = i * 2;
let sum = 0;
for (let i = 0; i < big.length; i++) sum += atn(big, i);
console.log(sum, len(big));
const fr = Object.freeze([1, 2]);
console.log(atn(fr, 1), len(fr));
class MyArr extends Array<number> {}
const ma = new MyArr(); ma.push(4, 5);
console.log(atn(ma, 1), len(ma));
try { at(null, 0); } catch (e: any) { console.log(e instanceof TypeError); }
try { len(undefined); } catch (e: any) { console.log(e instanceof TypeError); }
// stores
function put(o: any, i: any, v: any): void { o[i] = v; }
function putn(o: any, i: number, v: any): void { o[i] = v; }
const w: any[] = [0, 1, 2];
put(w, 0, "s"); putn(w, 1, { a: 1 }); put(w, 3, 3); putn(w, 5, 5); put(w, "x", 9); putn(w, 1.5, "f"); put(w, -1, "neg"); putn(w, 2, undefined);
console.log(JSON.stringify(w), w.length, (w as any).x, (w as any)[1.5], (w as any)[-1]);
const fz = Object.freeze([1, 2, 3]);
try { putn(fz, 0, 9); } catch (e: any) { } console.log(fz[0]);
const sealed = Object.seal([1, 2]);
putn(sealed, 1, 7); console.log(sealed[1]);
const u8 = new Uint8Array(2); putn(u8, 0, 300); put(u8, 1, 7); putn(u8, 5, 1); console.log(u8[0], u8[1], u8.length);
const keep: any[] = [];
for (let i = 0; i < 2000; i++) { keep.push(null); putn(keep, i, { v: "o" + i }); }
console.log(keep[1999].v, keep.length);
