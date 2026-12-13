// ??=, ||=, &&= on a dynamic value (union of two object types | undefined, unknown) (yaml stringify's tagObj ??= ...)
interface A { tag: string; a: number }
interface B { tag: string; b: string }
function pick(i: number): A | B { return i ? { tag: "A", a: i } : { tag: "B", b: "x" }; }
let t: A | B | undefined = undefined;
t ??= pick(1);
console.log(t.tag);
t ??= pick(0);
console.log(t.tag);
let u: unknown = 0;
u ||= "filled";
console.log(u);
u &&= 5;
console.log(u);
let w: unknown = null;
const r = (w ??= [1]);
console.log(JSON.stringify(r), JSON.stringify(w));
