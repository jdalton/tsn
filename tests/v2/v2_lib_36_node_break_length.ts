export {};
import { inspect } from "node:util";

console.log(inspect({ a: 1, b: 2 }, { breakLength: 3 }));
console.log(inspect({ a: 1, b: 2 }, { breakLength: Infinity }));
const nums: number[] = [];
for (let i = 0; i < 30; i++) nums.push(i * 7);
console.log(inspect(nums, { breakLength: 40 }));
console.log(inspect(nums, { breakLength: Infinity }));
console.log(inspect(nums));
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"];
console.log(inspect({ words, nested: { x: "a fairly long string value", y: [1, 2, 3] } }, { breakLength: 30 }));
console.log(inspect({ words, nested: { x: "a fairly long string value", y: [1, 2, 3] } }, { breakLength: 200 }));
console.log(inspect("a string that is longer than sixteen chars\nwith a newline", { breakLength: 20 }));
console.log(inspect({ s: "line one of the text\nline two" }, { breakLength: 10, depth: 0 }));
// compact: a number of inner levels joined on one line, or false
console.log(inspect({ a: { b: 1 } }, { compact: 1 }));
console.log(inspect({ a: { b: { c: { d: 1 } } }, e: [1, 2] }, { compact: 2 }));
console.log(inspect({ a: { b: 1 }, list: [1, 2, 3] }, { compact: false }));
console.log(inspect(nums, { compact: false }));
console.log(inspect(nums, { compact: 0 }));
console.log(inspect(new Map([["k", { v: [1, 2] }]]), { compact: 1 }));
console.log(inspect(new Set([1, 2, 3]), { compact: false, breakLength: 200 }));
console.log(inspect([{ a: 1 }, { b: 2 }], { compact: 5, depth: 0 }));
