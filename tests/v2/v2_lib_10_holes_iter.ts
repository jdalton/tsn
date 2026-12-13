export {};
// arrays with holes through the library, Map / Set iteration (for-of, spread, destructuring), JSON reviver deletion

const a: any[] = new Array(3);
console.log(a, a.length, Array(5));
a[1] = "x";
console.log(a, a.includes(undefined), a.indexOf(undefined), a.join("-"), JSON.stringify(a));
const b: any[] = [1, 2, 3, 4, 5, 6, 7, 8];
delete b[2]; delete b[3]; delete b[7];
console.log(b, b.length, Object.keys(b), Object.values(b));
console.log(b.map((x: number) => x * 10), b.filter(() => true), b.some((x: any) => x === undefined), b.every((x: any) => x !== undefined));
console.log(b.find((x: any) => x === undefined), b.findIndex((x: any) => x === undefined), b.at(2), b.slice(1, 4), b.concat([9]));
const s: any[] = [3, undefined, 1];
s.length = 5;
s.sort();
console.log(s, s.length);
const big: any[] = [];
big[150] = 1;
console.log(big);
const sp: any[] = [, 1, , 2, , ];
console.log(sp, sp.length, sp.flat(), Array.from(sp), [...sp]);

const m = new Map<string, number>([["a", 1], ["b", 2]]);
for (const [k, v] of m) console.log(k, v);
const st = new Set([3, 1, 3, 2]);
let acc = "";
for (const x of st) { acc += x; if (x === 1) st.add(9); }
console.log(acc, [...st], [...m.keys()], [...m.values()], [...m.entries()]);
const [first, second] = st;
console.log(first, second);

const rev = JSON.parse('{"keep":1,"drop":2,"arr":[1,2,3]}', (k: string, v: any) => (k === "drop" || v === 2 ? undefined : v));
console.log(rev, Object.keys(rev));
