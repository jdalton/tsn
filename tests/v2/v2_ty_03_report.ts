export {};
// tsn-types: report
// Report builds (src/types.rs): a mismatch is written to stderr once per place, the program runs as in Node.
function dbl(x: number): number { return x * 2; }
const xs: number[] = [1, 2];
for (let i = 0; i < 4; i++) console.log(dbl(xs[i]));
console.log((JSON.parse('{"a":"1"}') as { a: number }).a);
//= type mismatch at main.ts:4:14 (param): expected number, got undefined
//= type mismatch at main.ts:7:14 (as): expected { a: number; }, got Object { a }, whose a is string "1"
//= type mismatch at main.ts:7:13 (prop): expected number, got string "1"
//= 2
//= 4
//= NaN
//= NaN
//= 1
