export {};
// console.dir: util.inspect with the given depth / showHidden / colors on stdout (no colors on a pipe unless asked)
const o = { a: { b: { c: { d: [1, 2] } } }, s: "x" };
console.dir(o);
console.dir(o, { depth: 0 });
console.dir(o, { depth: null });
console.dir(o, { depth: Infinity, colors: true });
console.dir([1, 2], { showHidden: true });
console.dir("str");
console.dir();
console.dir(new Map([[1, { k: [] }]]), { unknownOption: 1 });
console.error("after");
