export {};
// Math's transcendental functions agree with V8 to the last bit (V8 uses its fdlibm port; glibc rounds differently)
console.log(Math.log(3), Math.log(10), Math.exp(1), Math.exp(-2.5), Math.sin(1e10), Math.cos(3), Math.tan(1.5));
let seed = 12345;
function rnd(): number { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
const fns: [string, (x: number) => number, (r: number) => number][] = [
  ["sin", Math.sin, (r) => (r - 0.5) * 200], ["cos", Math.cos, (r) => (r - 0.5) * 200], ["tan", Math.tan, (r) => (r - 0.5) * 20],
  ["asin", Math.asin, (r) => r * 2 - 1], ["acos", Math.acos, (r) => r * 2 - 1], ["atan", Math.atan, (r) => (r - 0.5) * 50],
  ["sinh", Math.sinh, (r) => (r - 0.5) * 40], ["cosh", Math.cosh, (r) => (r - 0.5) * 40], ["tanh", Math.tanh, (r) => (r - 0.5) * 10],
  ["asinh", Math.asinh, (r) => (r - 0.5) * 1000], ["acosh", Math.acosh, (r) => 1 + r * 100], ["atanh", Math.atanh, (r) => r * 2 - 1],
  ["exp", Math.exp, (r) => (r - 0.5) * 100], ["expm1", Math.expm1, (r) => (r - 0.5) * 4], ["log", Math.log, (r) => r * 1e6],
  ["log2", Math.log2, (r) => r * 1e3], ["log10", Math.log10, (r) => r * 1e5], ["log1p", Math.log1p, (r) => r * 3 - 0.9],
  ["cbrt", Math.cbrt, (r) => (r - 0.5) * 1e4],
];
for (const [name, f, gen] of fns) {
  let h = 0;
  const some: number[] = [];
  for (let i = 0; i < 3000; i++) {
    const y = f(gen(rnd()));
    const s = String(y);
    for (let j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) % 1000000007;
    if (i < 3) some.push(y);
  }
  console.log(name, h, some.join(" "));
}
let h2 = 0;
for (let i = 0; i < 3000; i++) { const s = String(Math.atan2((rnd() - 0.5) * 10, (rnd() - 0.5) * 10)); for (let j = 0; j < s.length; j++) h2 = (h2 * 31 + s.charCodeAt(j)) % 1000000007; }
console.log("atan2", h2);
console.log(Math.sin(-0), Math.log(0), Math.log(-1), Math.exp(Infinity), Math.atan2(-0, -1), Math.expm1(-0), Math.log1p(-1), Math.atanh(1));
