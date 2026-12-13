// Fuzz2 root cause 6: `**` / Math.pow differed from Node in the last digit. Node 24 computes v8::internal::math::pow, which with V8's
// default --use-std-math-pow is the C library's pow plus a few special cases (y == 2 -> x * x, y == 0.5 -> sqrt, NaN / ±1 ** ±Infinity);
// tsn's C compiler had constant-folded pow(constant, constant) with correctly rounded arithmetic instead. 200,000 pseudo-random pairs
// (mixed magnitudes, integer / fractional / special exponents), hashed over the shortest round-trip strings, plus constant operands.
let seed = 12345;
function rnd(): number {
  seed = (Math.imul(seed, 1103515245) + 12345) | 0;
  return ((seed >>> 8) & 0xffffff) / 16777216;
}
function pick(): number {
  const k = rnd();
  if (k < 0.2) return (rnd() - 0.5) * 20;
  if (k < 0.35) return rnd() * 2;
  if (k < 0.5) return Math.floor((rnd() - 0.5) * 100);
  if (k < 0.65) return (rnd() - 0.5) * 2000;
  if (k < 0.75) return (rnd() - 0.5) * 1e15;
  if (k < 0.85) return rnd() * 1e-5;
  const sp: number[] = [0, -0, 1, -1, 2, 0.5, -0.5, 3, -2, 1 / 3, NaN, Infinity, -Infinity, 1e300, -1e300, 1e-300, 2 ** 53, -9007199254740991 / 48.625];
  return sp[Math.floor(rnd() * sp.length)];
}
let h = 0;
let n = 0;
const sample: string[] = [];
for (let i = 0; i < 200000; i++) {
  const x = pick();
  let y = pick();
  if (rnd() < 0.3) y = Math.floor((rnd() - 0.5) * 80);
  const r = x ** y;
  const q = Math.pow(x, y);
  if (!Object.is(r, q)) console.log("** and Math.pow differ", x, y, r, q);
  const s = Object.is(r, -0) ? "-0" : String(r);
  for (let j = 0; j < s.length; j++) h = (Math.imul(h, 31) + s.charCodeAt(j)) | 0;
  n++;
  if (i % 4000 === 0) sample.push(`${x}**${y}=${s}`);
}
console.log(n, h);
console.log(sample.join("\n"));
// constant operands (the C compiler must not fold these differently from the library)
console.log(((-9007199254740991) / 48.625) ** 3, Math.pow(5.6634461436561345, 2), 205.7162858977208 ** 2, 4.7260867658113284e+95 ** 0.5);
console.log(2 ** 0.5, 10 ** -4, 1.1 ** 100, (-8) ** (1 / 3), (-2) ** 1023, 2 ** -1074, 0.1 ** 0.1, 7 ** 22, NaN ** 0, 1 ** Infinity, (-1) ** -Infinity);
let v = 1.5;
v **= 7.25;
console.log(v, (-0) ** -3, (-0) ** 0.5, (-Infinity) ** 0.5, (-Infinity) ** -3, Infinity ** -0.5);
// `**=` on fields and array elements, and as a value
const o = { a: 1.5 };
o.a **= 2;
const xs = [3, 4];
xs[1] **= 0.5;
let w = 10;
const r2 = (w **= -1) + 1;
console.log(o.a, xs.join(","), w, r2);
