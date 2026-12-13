// expect-error: error[TSN2023]: spreading an object of a union type is not supported yet (some fields only exist in some of the members)
// An `as` assertion is not a runtime fact: Node copies the properties the value really has (here the oauth variant's), so the spread stays rejected.
interface A { type: "a"; x?: number; }
interface B { type: "b"; y: string; z: number; }
type U = A | B;
function mk(n: number): U { return n ? { type: "b", y: "s", z: 1 } : { type: "a", x: 1 }; }
const u = mk(1);
const c = { ...(u as A), w: 2 };
console.log(JSON.stringify(c));
