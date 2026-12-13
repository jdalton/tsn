// Fuzz2 root cause 2, follow-up: every libm-backed Math function / operator with NaN, ±Infinity and -0 operands that only exist at
// run time (so the C compiler cannot constant-fold them), compared with Node. Guards against the GC build's clang folding other
// libm builtins (fmin/fmax/round/trunc/pow/...) unsafely for non-finite values.
// Math.sin / Math.cos are left out: they use the C library and differ from V8 (fdlibm) in the last digit for e.g. sin(-2.5) (open,
// docs/bugs.md); tan/asin/acos/sinh/cosh are explicitly "not supported yet" in tsn for the same reason.
const src: string = "ab";
const nan: number = src.charCodeAt(9);
const zero: number = src.length - 2;
const inf: number = 1 / zero;
const ninf: number = -1 / zero;
const nzero: number = -zero;
const vals: number[] = [nan, inf, ninf, nzero, zero, 0.5, -0.5, 1.5, -2.5, 2 ** 53, 1e300];
function s(x: number): string { return Object.is(x, -0) ? "-0" : String(x); }
const un: [string, (x: number) => number][] = [
  ["round", (x) => Math.round(x)], ["floor", (x) => Math.floor(x)], ["ceil", (x) => Math.ceil(x)], ["trunc", (x) => Math.trunc(x)], ["sign", (x) => Math.sign(x)], ["abs", (x) => Math.abs(x)],
  ["sqrt", (x) => Math.sqrt(x)], ["cbrt", (x) => Math.cbrt(x)], ["exp", (x) => Math.exp(x)], ["expm1", (x) => Math.expm1(x)], ["log", (x) => Math.log(x)], ["log2", (x) => Math.log2(x)],
  ["log10", (x) => Math.log10(x)], ["log1p", (x) => Math.log1p(x)], ["atan", (x) => Math.atan(x)],
  ["tanh", (x) => Math.tanh(x)], ["asinh", (x) => Math.asinh(x)],
  ["acosh", (x) => Math.acosh(x)], ["atanh", (x) => Math.atanh(x)], ["fround", (x) => Math.fround(x)], ["clz32", (x) => Math.clz32(x)],
];
for (const [n, f] of un) console.log(n, vals.map((v) => s(f(v))).join(" "));
const bin: [string, (x: number, y: number) => number][] = [
  ["min", (x, y) => Math.min(x, y)], ["max", (x, y) => Math.max(x, y)], ["pow", (x, y) => Math.pow(x, y)], ["**", (x, y) => x ** y],
  ["atan2", (x, y) => Math.atan2(x, y)], ["hypot", (x, y) => Math.hypot(x, y)], ["%", (x, y) => x % y], ["imul", (x, y) => Math.imul(x, y)],
];
for (const [n, f] of bin) for (const a of vals) console.log(n, s(a), vals.map((b) => s(f(a, b))).join(" "));
// the same through direct calls (no function value in between)
console.log(s(Math.min(nan, 1)), s(Math.max(1, nan)), s(Math.min(nzero, zero)), s(Math.max(nzero, zero)), s(Math.round(nan)), s(Math.round(-0.4)));
console.log(s(Math.floor(inf)), s(Math.ceil(ninf)), s(Math.trunc(nan)), s(nan ** 0), s(1 ** inf), s(nzero ** -1), s((-8) ** (1 / 3)));
console.log((nan | 0), (inf | 0), (ninf >>> 0), ~~nan, (nan > 0) === (nan <= 0), nan !== nan, Number.isNaN(Math.min(nan, inf)));
