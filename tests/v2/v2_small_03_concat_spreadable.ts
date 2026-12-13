export {};
// Array.prototype.concat: Symbol.isConcatSpreadable decides whether an item is spread (ECMA-262 23.1.3.1).
const flagged: number[] = [1, 2];
(flagged as any)[Symbol.isConcatSpreadable] = false;
const r = [0].concat(flagged as any);
console.log(r.length, JSON.stringify(r));
const like = { length: 2, 0: "a", 1: "b", [Symbol.isConcatSpreadable]: true };
console.log(JSON.stringify([0].concat(like as any)));
const recv: number[] = [7, 8];
(recv as any)[Symbol.isConcatSpreadable] = false;
console.log(JSON.stringify([].concat(recv as any)));
