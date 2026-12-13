// Math.floor / ceil / trunc / round / sign / fround / sqrt / abs inline (rt/tsn2_lib.h tsn2p_floor ...): every result
// bit for bit Node's, in a loop, in a function a loop calls, in a function that runs once, with arguments the solve
// knows to be numbers and arguments it does not.
const buf = new Float64Array(1);
const bits = new BigUint64Array(buf.buffer);
function hex(x: number): string {
  if (x !== x) return "nan";
  buf[0] = x;
  return bits[0].toString(16).padStart(16, "0");
}
const P52 = 4503599627370496, P53 = 9007199254740992, P63 = 9223372036854775808, P31 = 2147483648;
const base: number[] = [
  0, -0, 0.5, -0.5, 0.49999999999999994, -0.49999999999999994, 0.5000000000000001, -0.5000000000000001, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5,
  0.1, -0.1, 0.9, -0.9, 1, -1, 1e300, -1e300, Infinity, -Infinity, NaN, 5e-324, -5e-324, 1.7976931348623157e308,
  P31 - 0.5, P31, P31 + 0.5, -P31 - 0.5, -P31, -P31 + 0.5, 4294967295.5, -4294967296.5,
  P52 - 0.5, P52 - 1.5, -(P52 - 0.5), P52, P52 + 1, -(P52 + 1), P52 / 2 - 0.5, P52 / 2 + 0.25, -(P52 / 2 + 0.25),
  P53 - 1, P53, P53 + 2, -P53, P63, -P63, P63 - 1024, -(P63 + 2048), P63 * 2, 1e19, -1e19, 123456789.987654321, -123456789.987654321,
];
// neighbours of each value too
const vals: number[] = [];
for (const v of base) {
  vals.push(v);
  buf[0] = v;
  if (v === v && v !== Infinity && v !== -Infinity) {
    const b = bits[0];
    bits[0] = b + 1n;
    vals.push(buf[0]);
    if ((b & 0x7fffffffffffffffn) !== 0n) {
      bits[0] = b - 1n;
      vals.push(buf[0]);
    }
  }
}
let h = 0;
function mix(s: string) {
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
}
// 1. in a loop, numbers
const out: string[] = [];
for (let i = 0; i < vals.length; i++) {
  const x = vals[i];
  out.push(hex(Math.floor(x)) + " " + hex(Math.ceil(x)) + " " + hex(Math.trunc(x)) + " " + hex(Math.round(x)));
  out.push(hex(Math.sign(x)) + " " + hex(Math.fround(x)) + " " + hex(Math.sqrt(x)) + " " + hex(Math.abs(x)));
}
for (const s of out) mix(s);
console.log("loop", vals.length, h);
for (let i = 0; i < 12; i++) console.log(vals[i], out[2 * i], out[2 * i + 1]);
// 2. small functions a loop calls (no loop inside)
function fl(x: number): number { return Math.floor(x); }
function ce(x: number): number { return Math.ceil(x); }
function tr(x: number): number { return Math.trunc(x); }
function ro(x: number): number { return Math.round(x); }
function sg(x: number): number { return Math.sign(x); }
function fr(x: number): number { return Math.fround(x); }
function sq(x: number): number { return Math.sqrt(x); }
h = 0;
for (const x of vals) mix(hex(fl(x)) + hex(ce(x)) + hex(tr(x)) + hex(ro(x)) + hex(sg(x)) + hex(fr(x)) + hex(sq(x)));
console.log("fn", h);
// 3. the same reached with values of any type (ToNumber first)
function anyfl(x: any): number { return Math.floor(x); }
function anyro(x: any): number { return Math.round(x); }
function anytr(x: any): number { return Math.trunc(x); }
function anyce(x: any): number { return Math.ceil(x); }
function anysq(x: any): number { return Math.sqrt(x); }
function anysg(x: any): number { return Math.sign(x); }
const mixed: any[] = ["2.5", "-2.5", "", " 7.9 ", "abc", null, undefined, true, false, [], [3.7], { valueOf() { return -0.4; } }, "0x1f", "-0", 1e21, "1e-7"];
for (const m of mixed) console.log(typeof m, hex(anyfl(m)), hex(anyro(m)), hex(anytr(m)), hex(anyce(m)), hex(anysq(m)), hex(anysg(m)));
h = 0;
for (const x of vals) mix(hex(anyfl(x)) + hex(anyro(x)) + hex(anytr(x)) + hex(anyce(x)));
console.log("any", h);
// 4. a function that runs once, no loop
function once(a: number, b: number, c: number, d: number) {
  console.log(hex(Math.floor(a)), hex(Math.ceil(a)), hex(Math.round(a)), hex(Math.trunc(a)), hex(Math.floor(b)), hex(Math.ceil(b)), hex(Math.round(b)), hex(Math.trunc(b)));
  console.log(hex(Math.floor(c)), hex(Math.ceil(c)), hex(Math.round(c)), hex(Math.trunc(c)), hex(Math.floor(d)), hex(Math.ceil(d)), hex(Math.round(d)), hex(Math.trunc(d)));
}
once(vals[3], vals[5], vals[vals.length - 3], vals[24]);
// 5. results used as integers and in arithmetic
function idx(a: number[], x: number): number { return a[Math.floor(x * a.length)] + (Math.round(x * 10) | 0) + (Math.trunc(-x * 3) >>> 0) % 7; }
let acc = 0;
const tab = [3, 1, 4, 1, 5, 9, 2, 6];
for (let i = 0; i < 1000; i++) acc += idx(tab, (i * 0.618033988749895) % 1);
console.log("idx", acc);
// 6. -0 survives: 1 / result
function inv(x: number) { return [1 / Math.round(x), 1 / Math.ceil(x), 1 / Math.trunc(x), 1 / Math.floor(x)].join(","); }
for (const x of [-0, -0.2, -0.5, -0.9, 0.2, 0, -1e-320]) console.log(x, inv(x));
// 7. % with integer and fractional operands, signs and zeros
function md(a: number, b: number): string { return hex(a % b); }
const ms = [0, -0, 1, -1, 5, -5, 5.5, -5.5, 360, -360, 725.25, -725.25, P53, -P53, P31, 1e300, Infinity, -Infinity, NaN, 3, -3, 0.1];
h = 0;
for (const a of ms) for (const b of ms) mix(md(a, b));
console.log("mod", h, md(-6, 3), md(-0, 5), md(5, -0), md(-725.25, 360), md(7, Infinity), md(-7, -2));
// 8. Math.clz32 (ToUint32 of the argument)
function clz(x: number): number { return Math.clz32(x); }
h = 0;
for (const x of vals) mix(String(clz(x)) + "," + String(Math.clz32(x * 3)));
console.log("clz", h, clz(0), clz(-0), clz(1), clz(-1), clz(0.5), clz(4294967296), clz(4294967297), clz(2147483648), clz(NaN), clz(Infinity), clz(1e300), clz(-2147483649));
