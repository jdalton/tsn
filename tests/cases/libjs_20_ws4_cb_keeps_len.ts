// WS4 part 2 (src/codegen/cbkeeps.rs): the callback built-ins drop their per-iteration `k >= xs.length` test only when the callback
// provably cannot shrink the receiver. Every callback below shrinks it some indirect way (an alias, a called function, `.length =`,
// splice, an object field, a named function, a nested closure), so the test must stay; the last lines keep it out legitimately.
const a1 = [1, 2, 3, 4, 5];
const alias = a1;
let s1 = "";
a1.forEach((x) => { s1 += x; if (x === 2) alias.pop(); });
console.log(s1, a1.length);

function cut(a: number[]): void { a.length = 2; }
const a2 = [1, 2, 3, 4, 5];
console.log(a2.map((x) => { cut(a2); return x * 2; }).length, a2.length);

const a3 = [1, 2, 3, 4, 5];
console.log(a3.filter((x) => { if (x === 1) a3.length = 3; return true; }).join(","));

const a4 = [1, 2, 3, 4, 5];
console.log(a4.some((x) => { a4.splice(0, 1); return x > 4; }), a4.length);

const holder = { xs: [1, 2, 3, 4, 5] };
console.log(holder.xs.every((x) => { holder.xs.pop(); return x < 10; }), holder.xs.length);

const a6 = [10, 20, 30, 40];
function dropLast(x: number, i: number, arr: number[]): number { arr.pop(); return x; }
console.log(a6.reduce((acc, x, i, arr) => acc + dropLast(x, i, arr), 0), a6.length);

const a7 = [1, 2, 3, 4];
let seen7 = "";
console.log(a7.findIndex((x) => { seen7 += x; const f = () => a7.pop(); f(); return false; }), seen7);

const a8 = [5, 6, 7, 8];
const named = (x: number): boolean => { a8.pop(); return x > 100; };
console.log(a8.find(named), a8.length);

// callbacks that cannot shrink the receiver: writes to an array of another representation, pushes to a string array
const nums = [3, 1, 2];
const tally: string[] = [];
const sums = [0, 0, 0];
nums.forEach((n, i) => { sums[i] = n * 2; tally.push(String(n)); });
console.log(sums.join(","), tally.join(","), nums.map((n) => n + sums[0]).join(","));
