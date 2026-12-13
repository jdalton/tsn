// Number(s) / unary + on strings: decimal, 0x/0b/0o prefixes (either case, sign not allowed), Infinity,
// leading/trailing whitespace (including \t\n and Unicode whitespace), empty and all-whitespace are 0, 1e3, .5, 5. recognized, 1_000 not recognized.
const inputs: string[] = [
  "0x1F", "0X1f", "0x", "0b101", "0B101", "0b", "0o17", "0O17", "0o",
  "-0x10", "+0x10", "-0b11", "+0o17", "- 0x10",
  "Infinity", "+Infinity", "-Infinity", "inf", "infinity", "INFINITY", "NaN",
  " 12 ", "\t\n42\r\n", "\u00a012\u3000", "\ufeff7\ufeff", "\u1680 9 \u202f", "\u20288\u2029",
  "", "   ", "\t\n", "1e3", ".5", "5.", "1_000", "+.5e-3", "1e", "1e+", "0.0", "-0",
  "1e400", "-1e400", "007", "12px", "0x1p3", "1.5e+3", " +7 ", " -7 ", "+-7", "--7",
];
for (const s of inputs) {
  console.log("[" + JSON.stringify(s) + "] Number=" + String(Number(s)) + " unary=" + String(+s) + " isNaN=" + Number.isNaN(Number(s)));
}

// Non-numeric input: Number()'s other rules are unchanged
console.log("bool " + String(Number(true)) + " " + String(Number(false)) + " " + String(Number(null)) + " " + String(Number(undefined)));
console.log("num " + String(Number(12.5)) + " " + String(Number(-0)) + " " + String(Number(NaN)));

// Parsed values in arithmetic: 0x/0b/0o must all compute
const parts: string[] = ["0xff", "0b1010", "0o755", "-0o10", "1e2", ".25"];
let sum = 0;
for (const p of parts) sum += Number(p);
console.log("sum " + sum + " bits " + Number("0b1111").toString(2) + " hex " + Number("0x1f").toString(16));
