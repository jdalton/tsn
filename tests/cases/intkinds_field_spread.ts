// Object-literal spreads are conversion edges between field storage locations (codegen/fieldgroups.rs):
// a fraction reaching a field through a spread must keep that field double.
interface P { x: number }
interface Q { x: number; y: string }
interface R { n: number; tag: string }

function half(k: number): P { return { x: k / 2 }; }
const q1: Q = { x: 2, y: "a" };
const q2: Q = { ...half(1), y: "b" }; // Q.x gets 0.5 from P.x
console.log(q1.x * 3, q2.x * 3, q2.y);

// spread then overwrite: the spread's n is not copied
let r: R = { n: 1, tag: "r" };
for (let i = 0; i < 3; i++) r = { ...r, n: r.n * 2 + 1 };
console.log(r.n, r.tag);

// a dynamic spread: values not seen statically
const dyn: any = JSON.parse('{"n": 2.75}');
const r2: R = { tag: "d", ...dyn };
console.log(r2.n * 2, r2.tag);

// a spread of a class instance into an object type
class C { n = 0.25; tag = "c"; }
const r3: R = { ...new C() };
console.log(r3.n * 4, r3.tag);
