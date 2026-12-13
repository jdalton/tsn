// Fuzz bug 4 (seed 12945): Math.cbrt must match V8's fdlibm cbrt bit for bit (glibc / a correctly rounded root differ in the last bit).
console.log(Math.cbrt(15), Math.cbrt(-15), Math.cbrt(2), Math.cbrt(3), Math.cbrt(1e-310), Math.cbrt(-5e-324), Math.cbrt(1.7976931348623157e308));
console.log(Math.cbrt(0), Object.is(Math.cbrt(-0), -0), Math.cbrt(NaN), Math.cbrt(Infinity), Math.cbrt(-Infinity), Math.cbrt(27), Math.cbrt(0.001));
let h = 0;
let x = 0.5;
for (let i = 0; i < 20000; i++) {
  x = (x * 9301 + 49297) % 233280;
  const v = Math.cbrt(x / 7.3) + Math.cbrt(x * 1e-200) * 1e66 + Math.cbrt(-x * 1e150) * 1e-50;
  h = (h * 31 + v * 1e6) % 1e15;
}
console.log(h);
