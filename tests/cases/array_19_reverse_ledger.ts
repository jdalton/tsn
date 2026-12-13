// Test reverse: replay daily changes in reverse order, verifying first/last swap, unchanged sum, and restoration after a second reversal.
const deltas: number[] = [];
const reversed: number[] = [];
for (let i = 0; i < 16; i++) {
  const d = ((i * 43) % 61) - 30;
  deltas.push(d);
  reversed.push(d);
}

const balances: number[] = [];
let forward = 500;
for (const d of deltas) {
  forward += d;
  balances.push(forward);
}

let totalDelta = 0;
for (const d of deltas) totalDelta += d;

reversed.reverse();
const revFirst = reversed[0];
const revLast = reversed[reversed.length - 1];
let revTotal = 0;
for (const d of reversed) revTotal += d;

const expectedFirst = deltas[deltas.length - 1];
const expectedLast = deltas[0];
const mirrors = reversed.every((v, i) => v === deltas[deltas.length - 1 - i]);

reversed.reverse();
let restored = true;
for (let i = 0; i < deltas.length; i++) {
  if (reversed[i] !== deltas[i]) restored = false;
}

let ups = 0;
for (let i = 1; i < balances.length; i++) {
  if (balances[i] > balances[i - 1]) ups++;
}

console.log("count", deltas.length, "totalDelta", totalDelta, "revTotal", revTotal);
console.log("revFirst", revFirst, expectedFirst, "revLast", revLast, expectedLast);
console.log("finalBalance", forward, "min", balances[0], "last", balances[balances.length - 1]);
console.log("mirrors", mirrors, "restored", restored, "ups", ups, "down", balances.length - 1 - ups);
