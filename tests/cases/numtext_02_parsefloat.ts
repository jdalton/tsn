// parseFloat(s): 0x is not recognized ("0x10" is 0), the "Infinity" prefix is recognized ("Infinityabc" is Infinity), "inf" is NaN;
// skips leading whitespace and takes the longest parsable prefix ("1e" is 1, "5." is 5, ".5" is 0.5).
const inputs: string[] = [
  "0x10", "0X10", "0x", "0b101", "0o17",
  "Infinity", "Infinityabc", "-Infinity x", "+Infinity", "inf", "Infinityx",
  " 3.14 ", "\t\n-2.5e3xyz", " \u00a01.5\u3000", "\ufeff.25",
  "1e3", "1e", "1e+", "1e+2", ".5", ".", "5.", "5.e2", "+.5e-3", "-.5e-3",
  "", "   ", "abc", "-", "+", "1_000", "12px", "007", "-0", "  42abc",
];
for (const s of inputs) {
  const v = parseFloat(s);
  console.log("[" + JSON.stringify(s) + "] parseFloat=" + String(v) + " isNaN=" + Number.isNaN(v) + " sign=" + (v === 0 && 1 / v < 0 ? "-0" : ""));
}

// Differences between parseFloat and Number: prefixes and 0x
const pairs: string[] = ["0x10", "1e", "12px", "Infinityabc", "  .75em", "1.2.3"];
for (const p of pairs) console.log("diff " + JSON.stringify(p) + " Number=" + String(Number(p)) + " parseFloat=" + String(parseFloat(p)));

// The extracted number is used in computation
let total = 0;
for (const s of ["1.5kg", "2.5kg", " -0.5kg", "3kg?"]) total += parseFloat(s);
console.log("total " + total);
console.log("Number.parseFloat " + String(Number.parseFloat(" 9.5abc")));
