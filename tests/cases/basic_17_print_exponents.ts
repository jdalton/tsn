// Test printing formats for very large and very small numbers, including the scientific-notation switch boundary.
console.log("big", 1e21, 1e20, 1.5e21, 2.5e22);
console.log("small", 1e-7, 1e-6, 1.5e-7, 2.5e-8);
console.log("neg", -1e21, -1e-7);
console.log("mul", 1e10 * 1e11, 1e-3 * 1e-4);
console.log("div", 1e21 / 1e3, 1e-7 / 1e3);
console.log("max", Number.MAX_VALUE, Number.MIN_VALUE);
console.log("eps", Number.EPSILON);

let scaled = 1;
for (let i = 0; i < 25; i++) {
  scaled *= 10;
}
console.log("scaled", scaled);

let tiny = 1;
for (let i = 0; i < 9; i++) {
  tiny /= 10;
}
console.log("tiny", tiny);

let mix = 1e-7;
for (let i = 0; i < 5; i++) {
  mix *= 1000;
}
console.log("mix", mix, mix / 1e7);
