// Math.min / Math.max of three and more arguments, and the one-argument Math functions, called on numbers and on values
// that need ToNumber (in order, every argument, before the result)
function span(r: number, g: number, b: number): number { return Math.max(r, g, b) - Math.min(r, g, b); }
function mm(a: any, b: any, c: any, d: any): string { return Math.max(a, b, c, d) + "/" + Math.min(a, b, c, d); }
let t = 0;
for (let i = 0; i < 1000; i++) t += span(i % 7, (i * 3) % 11, (i * 5) % 13);
console.log(t, span(1, NaN, 3), span(-0, 0, -0), Object.is(Math.max(-0, -0, -0), -0), Object.is(Math.min(0, -0, 0), -0), Object.is(Math.max(-0, 0, -0), 0));
let order = "";
const o = (n: string, v: any) => ({ valueOf() { order += n; return v; } });
console.log(mm(o("a", 1), o("b", NaN), o("c", 3), o("d", "x")), order);
console.log(mm("5", null, undefined, true), mm("5", null, " 7 ", true), mm(1, 2, 3, 4), mm(-Infinity, Infinity, 0, -0));
let threw = "";
try { Math.max(1, o("e", 2) as any, Symbol() as any, o("f", 3) as any); } catch (e) { threw = (e as Error).constructor.name; }
console.log(threw, order, Math.max(1, 2, 3, 4, 5, 6, 7, 8), Math.min(1, 2, 3, 4, 5, 6, 7, 8, 9, -1), Math.max(), Math.min(), Math.max("3" as any));
function trig(n: number): number {
  let s = 0;
  for (let i = 1; i <= n; i++) {
    const x = i / 8;
    s += Math.sin(x) * Math.cos(x) + Math.tan(x / 100) + Math.atan(x) + Math.asin(1 / i) + Math.acos(1 / i) + Math.atan2(x, i);
    s += Math.sinh(x / 50) + Math.cosh(x / 50) + Math.tanh(x) + Math.asinh(x) + Math.acosh(x + 1) + Math.atanh(1 / (i + 1));
    s += Math.exp(x / 10) + Math.expm1(x / 100) + Math.log(x) + Math.log2(x) + Math.log10(x) + Math.log1p(x) + Math.cbrt(x);
    s += Math.sign(x - 3) + Math.fround(x / 3) + Math.clz32(i * 1000);
  }
  return s;
}
console.log(trig(40).toFixed(9), Math.sign(-0), Object.is(Math.sign(-0), -0), Math.sign(NaN), Math.sign("-3" as any), Math.clz32(0), Math.clz32(-1), Math.clz32(2 ** 32 + 1), Math.clz32(0.5));
console.log(Math.fround(5.5), Math.fround(5.05), Math.fround(2 ** 150), Math.cbrt(-27), Math.log(-1), Math.atan2(0, -0), Math.atan2(o("y", 1) as any, o("x", 1) as any), order);
console.log(Math.sin("0.5" as any), Math.exp(null as any), Math.log(undefined as any), Math.cos(o("z", 0) as any), order);
