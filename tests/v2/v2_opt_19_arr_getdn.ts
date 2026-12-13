export {};
// Round 3 (w166): an element read by a key not proven an integer whose every use is a number operation (`a[i] >= 48`,
// `a[i] - 48`, `s + a[i]`) reads the number directly (I32 / double elements kinds: no tagged value); holes, out of range
// and non-index keys take the generic path; booleans / null / undefined elements convert like ToNumber
type P = { at: number };
function sumFrom(a: number[], p: P, n: number): number {
  let s = 0;
  for (let i = p.at; i < p.at + n; i++) s = s + a[i];
  return s;
}
function countDigits(a: number[], p: P): number {
  let c = 0;
  let i = p.at;
  while (i < a.length && a[i] >= 48 && a[i] <= 57) {
    c++;
    i++;
  }
  return c;
}
const ints = [48, 49, 50, 32, 51];
const dbls = [0.5, 1.25, -2.5, 1e300];
console.log("ints", sumFrom(ints, { at: 0 }, 5), countDigits(ints, { at: 0 }), countDigits(ints, { at: 4 }));
console.log("dbls", sumFrom(dbls, { at: 0 }, 3), sumFrom(dbls, { at: 1 }, 3));
// out of range: undefined → NaN; fractional / negative / NaN keys: named properties (undefined here)
console.log("oob", sumFrom(ints, { at: 3 }, 3), sumFrom(ints, { at: 0.5 }, 1), sumFrom(ints, { at: -1 }, 1), sumFrom(ints, { at: NaN }, 1));
// -0 is index 0
console.log("negzero", sumFrom(ints, { at: -0 }, 1));
// holes read the prototype chain (undefined → NaN)
const holes: number[] = [1, 2, 3];
holes[5] = 10;
console.log("holes", sumFrom(holes, { at: 0 }, 3), sumFrom(holes, { at: 3 }, 1), sumFrom(holes, { at: 5 }, 1));
// mixed primitives (booleans, null, undefined) through the same function
const mixed = [true, null, undefined, 4, false] as unknown as number[];
console.log("mixed", sumFrom(mixed, { at: 0 }, 2), sumFrom(mixed, { at: 3 }, 2), sumFrom(mixed, { at: 1 }, 3));
// an array that changes kind between reads (int → double → tagged)
const grow: number[] = [1, 2];
console.log("grow", sumFrom(grow, { at: 0 }, 2));
grow.push(2.5);
console.log("grow", sumFrom(grow, { at: 0 }, 3));
(grow as unknown as (number | boolean)[]).push(true);
console.log("grow", sumFrom(grow, { at: 0 }, 4));
// a receiver that may be undefined: TypeError
function first(a: number[] | undefined, p: P): number {
  return a![p.at] + 1;
}
console.log("maybe", first([5], { at: 0 }));
try {
  console.log(first(undefined, { at: 0 }));
} catch (e) {
  console.log("maybe", (e as Error).name);
}
