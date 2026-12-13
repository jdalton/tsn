export {};
const obj = { a: 1, b: { c: 2, d: [3, 4] }, e: "five", f: undefined as number | undefined };
const { a, b: { c, d: [d0, d1] }, e: ee = "dflt", f = 6, g = a + 10 } = obj as any;
console.log(a, c, d0, d1, ee, f, g);
const { a: _a, ...rest } = obj;
console.log(rest, _a);
const [x, , y = 9, ...ys] = [1, 2, undefined, 4, 5];
console.log(x, y, ys);
const [p, q] = "hé!";
console.log(p, q);
let m = 1, n = 2;
[m, n] = [n, m];
console.log(m, n);
const target: any = { arr: [] };
({ a: target.first, b: { c: target["second"] } } = obj);
[target.arr[0], target.arr[1] = "dd"] = ["z"];
console.log(target);
let k1: number, k2: string;
const r = ({ a: k1, e: k2 } = obj);
console.log(k1, k2, r === obj);
function f1({ x, y = 2 }: { x: number; y?: number }, [z, ...zs]: number[], w = x + 100, ...more: any[]) {
  return [x, y, z, zs, w, more];
}
console.log(f1({ x: 1 }, [7, 8, 9]), f1({ x: 1, y: 5 }, [], 3, "m1", "m2"));
const g2 = ({ name = "anon", tags: [first = "none"] = [] }: any = {}) => `${name}:${first}`;
console.log(g2(), g2({ name: "n" }), g2({ tags: ["t"] }));
const fns: (() => number)[] = [];

const pairs = [[1, "one"], [2, "two"]] as const;
const out: string[] = [];
const arr2 = pairs.map(([num, word]) => `${num}=${word}`);
console.log(arr2, out);
// spread
const base = [1, 2, 3];
const more = [0, ...base, 4, ..."ab"];
console.log(more, [...base], [...[]]);
function sum(...xs: number[]) { return xs.reduce((s, v) => s + v, 0); }
console.log(sum(...base), sum(1, ...base, 10));
const o2 = { ...obj, a: 100, ...{ z: 26 }, ...(null as any), ...(undefined as any) };
console.log(o2);
class V { constructor(...all: number[]) { console.log("V", all); } }
new V(...base);
function count(a: any, b?: any) { return [a, b]; }
console.log(count(1), count(1, 2));
const om = { m(...args: number[]) { return args.length; } };
console.log(om.m(...base, ...base));
