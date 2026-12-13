// Test whether the right-hand side effects run during && || ?? short-circuiting, their order and count, accumulating call counts with counters.
let calls = 0;
let trace = "";

function check(tag: string, value: boolean): boolean {
  calls++;
  trace += tag;
  return value;
}

let andHits = 0;
for (let i = 0; i < 6; i++) {
  if (check("L" + i, i % 2 === 0) && check("R" + i, i < 3)) {
    andHits++;
  }
}
console.log("andHits", andHits, "calls", calls);
console.log("andTrace", trace);

calls = 0;
trace = "";
let orHits = 0;
for (let i = 0; i < 6; i++) {
  if (check("L" + i, i >= 2) || check("R" + i, i === 4)) {
    orHits++;
  }
}
console.log("orHits", orHits, "calls", calls);
console.log("orTrace", trace);

let nullCalls = 0;
let nullTrace = "";
function maybe(tag: string, value: number | null): number | null {
  nullCalls++;
  nullTrace += tag;
  return value;
}
function supply(tag: string, value: number): number {
  nullCalls++;
  nullTrace += tag;
  return value;
}
const r1 = maybe("A", 0) ?? supply("B", 9);
const r2 = maybe("C", null) ?? supply("D", 9);
const r3 = maybe("E", 5) ?? supply("F", 9);
const r4 = maybe("G", null) ?? supply("H", 9);
console.log("r", r1, r2, r3, r4);
console.log("nullCalls", nullCalls, "nullTrace", nullTrace);

const zero: number | null = 0;
const kept = zero ?? 42;
const fromOr = zero || 42;
console.log("kept", kept, "fromOr", fromOr);

let sideEffects = 0;
for (let k = 0; k < 5; k++) {
  const hit = k === 2 && (sideEffects += 1) > 0;
  if (hit) {
    sideEffects += 10;
  }
}
console.log("sideEffects", sideEffects);
