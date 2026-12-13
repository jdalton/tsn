export {};
// Number::toString's shortest digits at powers of two, and ** / Math.pow as V8 computes them
const xs = [2 ** -24, 2 ** -44, 2 ** -1074, 2 ** 60, 2 ** 70, 2 ** -10, 2 ** -1022, 2 ** 1023, 5e-324, 1e21, 1e-7, 0.1, 1 / 3, 123e-20, 9007199254740993, 2 ** 53 + 2, 1.7976931348623157e308];
for (const x of xs) console.log(String(x), String(-x), x.toString(), `${x}`, JSON.stringify(x));
let bad = 0;
for (let e = -1074; e <= 1023; e++) { const v = 2 ** e; if (Number(String(v)) !== v) bad++; }
console.log("round-trip failures", bad);
for (let e = -1074; e <= 1023; e += 37) console.log(e, String(2 ** e), String(3 * 2 ** e));
const a = (-9007199254740991) / 48.625, b = 5.6634461436561345, c = 205.7162858977208, d = 4.7260867658113284e+95;
console.log(a ** 3, Math.pow(b, 2), c ** 2, d ** 0.5, (-0) ** 0.5, (-Infinity) ** 0.5, 0 ** 0.5, (-4) ** 0.5, 3 ** 2, (-1.5) ** 2);
console.log(2 ** 0.5, 10 ** -4, 1.1 ** 100, (-8) ** (1 / 3), (-2) ** 1023, 2 ** -1074, 0.1 ** 0.1, 7 ** 22, NaN ** 0, 1 ** Infinity, (-1) ** -Infinity);
