// Static members named `name` / `length` replace the class's own; own names shown by inspect.
class A { static a = 1; static name = "x"; static length = 5; static b = 2; }
console.log(Object.keys(A), Object.getOwnPropertyNames(A), A.name, A.length);
console.log(A, new A());
class C extends A {}
console.log(C, C.name, Object.keys(C), new C());
const E = class { static name = "ee"; };
console.log(E, new E(), [E], { E });
class H { static name = "H2"; static create() { return new this(); } v = this.constructor.name; }
console.log(H.create(), H.name);
H.name = "H3";
console.log(H.create(), Object.getOwnPropertyDescriptor(H, "name"));
class Err extends Error { static name = "Renamed"; }
console.log(new Err("m").name, Err.name);
function f(): void {}
Object.defineProperty(f, "name", { value: "g" });
console.log(f, f.name);
