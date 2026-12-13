export {};
import { Buffer } from "node:buffer";
// Boxed NaN has either sign (docs/design-v2-ir.md §1.1): every NaN a program computes is the same value everywhere.
function nans(zero: number, inf: number): number[] {
  const x: number[] = [];
  x.push(zero / zero);
  x.push(-(zero / zero));
  x.push(inf - inf);
  x.push(Math.sqrt(zero - 1));
  x.push(-Math.sqrt(zero - 1));
  x.push(inf * zero);
  x.push(inf % 2);
  x.push((zero - 2) ** 0.5);
  x.push((zero - 8) ** (1 / 3));
  x.push(NaN);
  x.push(-NaN);
  x.push(Number("x"));
  x.push(parseFloat("-"));
  x.push(Math.log(zero - 1));
  x.push(zero / zero + 1);
  x.push(Math.max(zero / zero, 1));
  x.push(Math.abs(-(zero / zero)));
  x.push(Math.floor(inf - inf));
  return x;
}
const ns = nans(Number("0"), Number("Infinity"));
// a fast loop: results of arithmetic stored without a test
for (let i = 0; i < ns.length; i++) ns[i] = -ns[i] * 2 + 1;
const out: string[] = [];
for (const a of ns) {
  let ok = "";
  for (const b of ns) {
    const s = new Set<number>([a]);
    const m = new Map<unknown, string>([[a, "v"]]);
    s.add(b);
    m.set(b, "w");
    ok += s.size === 1 && s.has(b) && m.size === 1 && m.get(NaN) === "w" && [1, a].includes(b) && [1, a].indexOf(b) === -1
      && Object.is(a, b) && !(a === b) && a !== b && !(a == b) ? "." : "X";
    const u: unknown = a, w: unknown = b;
    ok += u === w || u == w || !Object.is(u, w) ? "X" : "";
    switch (u) { case w: ok += "X"; break; default: }
  }
  out.push(ok + " " + [a, typeof a, isNaN(a), Number.isNaN(a), String(a), JSON.stringify([a]), a ? 1 : 0, a | 0].join(" "));
}
for (const l of new Set(out)) console.log(l);
function bytes(a: number): string {
  const f32 = new Float32Array(1), f64 = new Float64Array(1);
  f32[0] = a; f64[0] = a;
  const dv = new DataView(new ArrayBuffer(16));
  dv.setFloat64(0, a); dv.setFloat32(8, a);
  const bf = Buffer.alloc(12);
  bf.writeDoubleLE(a, 0); bf.writeFloatLE(a, 8);
  return [new Uint8Array(f32.buffer), new Uint8Array(f64.buffer), new Uint8Array(dv.buffer), bf].map((x) => Buffer.from(x).toString("hex")).join(" ");
}
// the bytes of the hardware's NaN (their sign is Node's too), from numbers and from values of unknown type
function four(z: number, f: number): void {
  for (const x of [z / z, -(z / z), f - f, Math.sqrt(z - 1), NaN]) console.log(bytes(x));
}
function fourAny(z: any, f: any, m: any): void {
  for (const x of [z / z, -(z / z), f - f, m.sqrt(z - 1), NaN]) console.log(bytes(x));
}
four(Number("0"), Number("Infinity"));
fourAny(Number("0"), Number("Infinity"), Math);
// foreign NaNs: read from bytes, kept in arrays, computed with
const raw = new Uint32Array([0xdeadbeef, 0xfff9abcd, 1, 0x7ff00000, 0xffffffff, 0xffffffff, 7, 0x7ff40000, 1, 0xfffa0000]);
const fs = new Float64Array(raw.buffer), fg = new Float32Array(new Uint32Array([0xffffffff, 0x7fa00001, 0xff800001]).buffer);
const got: number[] = [];
for (let i = 0; i < fs.length; i++) got.push(fs[i]);
for (let i = 0; i < fg.length; i++) got.push(fg[i]);
let sum = 0;
for (let i = 0; i < got.length; i++) { got[i] = -got[i]; sum += got[i]; }
got.push(sum, Buffer.from(raw.buffer).readDoubleLE(0), new DataView(raw.buffer).getFloat64(8, true), structuredClone(fs)[0], structuredClone(got[0]));
const it = new Set<unknown>(got);
console.log(got.join(), it.size, it.has(NaN), got.map((x) => typeof x).join());
// holes of number arrays
const h: number[] = [1, 2, NaN];
h.length = 5;
let t = "";
for (let i = 0; i < h.length; i++) t += (i in h ? "y" : "n") + h[i] + (h[i] + 1) + " ";
console.log(t, h.includes(NaN), h.indexOf(NaN), h.length);
