// A parameter with a default value: only undefined triggers the default, null is passed through (Node's rule)
function f(x: number = 5): number { return x; }
function g(s: number = 1, t: number = 2): string { return `${s} ${t}`; }
const n: any = null;
const u: any = undefined;
console.log(f(n), f(u), f(), f(3));
console.log(g(n, u), g(u, n));
