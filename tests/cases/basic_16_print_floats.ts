// Test decimal printing and floating-point arithmetic: 0.1+0.2, division results, and decimal accumulation.
let tenths = 0;
for (let i = 1; i <= 10; i++) {
  tenths += i / 10;
}
console.log("tenths", tenths, tenths === 5.5);
console.log("classic", 0.1 + 0.2, 0.3 - 0.1, 0.1 * 3);
console.log("div", 1 / 3, 2 / 3, 10 / 4, 7 / 2, -1 / 8);
console.log("small", 0.5, 0.25, 0.125, 1.5, 2.75);
console.log("round", Math.round(2.5), Math.floor(2.9), Math.ceil(2.1));
console.log("sqrt", Math.sqrt(2), Math.sqrt(16));

let frac = 0.5;
let steps = 0;
while (frac < 1000) {
  frac *= 3;
  steps++;
}
console.log("steps", steps, frac);
console.log("toFixed", (1 / 3).toFixed(4), (2 / 3).toFixed(6));

let avg = 0;
let count = 0;
for (let i = 1; i <= 25; i++) {
  avg += (i % 7) / 4;
  count++;
}
console.log("avg", avg / count);
