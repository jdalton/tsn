// A function with properties asserted through unknown / any to a plain function type is callable (codegen/callas.rs: a view of
// its call slot). Node: "2 <2>" etc. (w-cjs: the npm package bytes, docs/bugs.md 12-07).
function f(n: number) { return n + 1; }
f.format = function (n: number) { return "<" + n + ">"; };
const g = f as unknown as (n: number) => number;
console.log(g(1), f.format(2));
const h = f as any as (n: number) => number;
console.log(h(41), [1, 2, 3].map(g).join(","));
f.format = (n: number) => "[" + n + "]";
console.log((f as unknown as (n: number) => number)(9), f.format(3));
// a different function representation on the target side: the adapter converts the return value
const k = f as unknown as (n: number) => unknown;
console.log(k(4));
