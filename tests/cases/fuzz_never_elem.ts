// Fuzz bug 7 (seed 11594): a callback parameter narrowed to never (filter with an inferred type predicate `x is never`)
// produced `void hv = ...` in C. Values of type never / undefined / null occupy no storage: array slots hold a char filler.
const ve: number[] = [3, 0];
console.log(ve.filter((x) => ((0 === x) && (x !== x))).findIndex((x) => x));
console.log(ve.filter((x) => ((0 === x) && (x !== x))).map((x) => 5).length);
console.log(JSON.stringify(ve.filter((x) => ((0 === x) && (x !== x)))));
const e: never[] = [];
console.log(e.map((x) => 1).length, e.filter((x) => x).length, e.length, e.findIndex((x) => x), e.some((x) => x), e.every((x) => x));
console.log([].filter((x) => x).length, [].map((x) => 2).length);
const u: undefined[] = [undefined, undefined];
console.log(u.filter((x) => true).length, u.map((x) => 1).length, u.findIndex((x) => x === undefined), u.some((x) => x));
console.log(u.map((x) => { }).filter((x) => x === undefined).length, u.filter(Boolean).length);
const n: null[] = [null];
console.log(n.filter((x) => x === null).length, JSON.stringify(n));
