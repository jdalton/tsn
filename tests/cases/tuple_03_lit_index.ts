// An array literal read once by index (colord's hsvaToRgba: `channel([v, c, b, b, d, v][module])`) is a stack array
// (codegen/tuple.rs lit_index): in range, fractional, NaN, negative and -0 indexes (properties: undefined); string and object
// elements; an index with effects; elements with effects keep the ordinary array. (An integer index past the end stops, as
// for any array read typed as present.)
function pick(v: number, c: number, b: number, i: number): number {
  return [v, c, b, b, c, v][i];
}
let acc = 0;
for (let i = 0; i < 6; i++) acc += pick(1, 10, 100, i);
console.log(acc, pick(1, 2, 3, -1), pick(1, 2, 3, 1.5), pick(1, 2, 3, NaN), pick(1, 2, 3, -0));
const names = (k: number): string => ["zero", "one", "two"][k];
console.log(names(2), names(0) + names(1));
type P = { x: number };
const a: P = { x: 1 }, b: P = { x: 2 };
const pickP = (k: number): P => [a, b, a][k];
console.log(pickP(1).x, pickP(2) === a);
let n = 0;
const next = () => n++;
console.log([5, 6, 7][next()], [5, 6, 7][next()], n);
let log = "";
const eff = (s: string, v: number) => { log += s; return v; };
console.log([eff("a", 1), eff("b", 2), eff("c", 3)][eff("i", 2)], log);
