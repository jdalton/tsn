export {};
// Math.min / max / imul of two arguments as C operations: NaN, -0 against +0, ToNumber of primitives and of objects (in order)
const show = (x: number) => (Object.is(x, -0) ? "-0" : String(x));
const xs = [0, -0, 1, -1, 2.5, NaN, Infinity, -Infinity, 4294967297, -2147483649, 1e20];
const rows: string[] = [];
for (const a of xs) {
  const r: string[] = [];
  for (const b of xs) r.push(show(Math.min(a, b)) + "/" + show(Math.max(a, b)) + "/" + show(Math.imul(a, b)));
  rows.push(r.join(" "));
}
console.log(rows.join("\n"));
const prims: any[] = [true, false, null, undefined, "3", "", " 7 ", "x", 2];
for (const a of prims) console.log(show(Math.min(a, 1)), show(Math.max(a, 1)), show(Math.imul(a, 3)));
// values the compiler knows nothing about
const top: any[] = JSON.parse('[3, "4", null, true, -0, 1e400]'.replace("1e400", "1e308"));
for (const a of top) for (const b of top) console.log(show(Math.min(a, b)), show(Math.max(b, a)), Math.imul(a, b));
// in a loop over a typed array (a fast loop's operation)
const u = new Uint8Array(1000);
for (let i = 0; i < u.length; i++) u[i] = (i * 37) & 255;
let lo = 255, hi = 0, h = 0;
for (let i = 0; i < u.length; i++) {
  lo = Math.min(lo, u[i]);
  hi = Math.max(u[i], hi);
  h = Math.imul(h ^ u[i], 16777619);
}
console.log(lo, hi, h);
function clamp(x: number, a: number, b: number) { return Math.max(a, Math.min(x, b)); }
console.log(clamp(5, 0, 3), clamp(-1, 0, 3), clamp(NaN, 0, 3), show(clamp(-0, 0, 3)));
console.log(Math.min(1), Math.max(), Math.min(3, 1, 2), Math.max(1, 2, 3, NaN));
