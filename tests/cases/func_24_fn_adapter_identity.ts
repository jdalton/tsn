// Changing a function value's representation: (n: number) => void handed to (x: unknown) => void; the same function converted over is still the same value (deleted by identity)
type Any1 = (x: unknown) => void;
const list: Any1[] = [];
function add(h: Any1): void { list.push(h); }
function remove(h: Any1): void { const i = list.indexOf(h); if (i >= 0) list.splice(i, 1); }
const out: string[] = [];
const a = (n: number) => { out.push("a" + (n + 1)); };
const b = (s: number) => { out.push("b" + (s * 2)); };
const c = () => { out.push("c"); };
add(a as Any1); add(b as Any1); add(c);
for (const h of list) h(list.length === 3 ? 41 : 0);
remove(a as Any1);
console.log(list.length, list.indexOf(b as Any1), list.indexOf(c));
const g = (x: unknown) => out.push("g" + typeof x);
const keep: ((x: number) => number)[] = [g];
console.log(keep[0](5), keep.indexOf(g));
console.log(out.join(","));
