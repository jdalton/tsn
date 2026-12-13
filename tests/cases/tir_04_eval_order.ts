// Evaluation order (bug ledger class E): operands, arguments, keys before values, template parts, literals, comparisons run left to right.
const log: string[] = [];
function f(t: string, v: number): number { log.push(t); return v; }
function s(t: string, v: string): string { log.push(t); return v; }
function g(a: number, b: number, c: number): number { return a * 100 + b * 10 + c; }
console.log(f("a", 1) + f("b", 2), f("c", 3) * f("d", 4) - f("e", 5));
console.log(g(f("x", 1), f("y", 2), f("z", 3)));
const d: Record<string, number> = {};
d[s("k", "q")] = f("v", 7);
const o: any = {};
o[s("k2", "w")] = f("v2", 8);
const arr = [1, 2, 3];
arr[f("i", 0)] = f("r", 9);
let x = 1;
const y = x + (x = 5) + x;
console.log(y, d.q, o.w, arr.join(","));
console.log(`${f("t1", 1)}-${f("t2", 2)}`, [f("l1", 1), f("l2", 2)].length, { a: f("o1", 1), b: f("o2", 2) }.b);
console.log(f("m", 1) < f("n", 2), f("p", 1) === f("q", 1));
console.log(log.join(" "));
