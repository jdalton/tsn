export {};
// Object.is / create / defineProperty / defineProperties / getOwnPropertyDescriptors / getOwnPropertyNames, Reflect.defineProperty
console.log(Object.is(NaN, NaN), Object.is(0, -0), Object.is(-0, -0), Object.is("a", "a"), Object.is({}, {}));
const proto = { greet(this: any) { return "hi " + this.name; } };
const o: any = Object.create(proto);
o.name = "x";
console.log(o.greet(), Object.getPrototypeOf(o) === proto, Object.keys(o));
const o2: any = Object.create(proto);
o2.name = "y";
console.log(o2.greet());
const n: any = Object.create(null);
n.a = 1;
console.log(n, Object.getPrototypeOf(n), "toString" in n);
const c: any = Object.create(proto, { v: { value: 3, enumerable: true }, h: { value: 4 } });
console.log(c, c.h, Object.keys(c));

const d: any = {};
Object.defineProperty(d, "hidden", { value: 1 });
Object.defineProperty(d, "shown", { value: 2, enumerable: true, writable: true, configurable: true });
console.log(d, d.hidden, Object.keys(d), JSON.stringify(d));
console.log(Object.getOwnPropertyDescriptor(d, "hidden"));
Object.defineProperty(d, "hidden", { value: 1 });   // same value: allowed
let store = 10;
Object.defineProperty(d, "acc", { get() { return store; }, set(v: number) { store = v * 2; }, enumerable: true, configurable: true });
d.acc = 4;
console.log(d.acc, d);
Object.defineProperty(d, "acc", { value: "data now" });
console.log(Object.getOwnPropertyDescriptor(d, "acc"));
Object.defineProperty(d, "shown", { enumerable: false });
console.log(Object.keys(d), Object.getOwnPropertyNames(d));
console.log(Reflect.defineProperty(d, "hidden", { value: 2 }), Reflect.defineProperty(d, "fresh", { value: 2 }), d.fresh);
const p: any = {};
Object.defineProperties(p, { a: { value: 1, enumerable: true }, b: { get() { return 2; }, enumerable: true } });
console.log(p, p.b);
class Pt { x = 1; get y() { return 2; } }
const descs = Object.getOwnPropertyDescriptors(new Pt());
console.log(descs);
const clone = Object.create(Object.getPrototypeOf(new Pt()), Object.getOwnPropertyDescriptors(new Pt()));
console.log(clone, clone.y, clone instanceof Pt);
const arr: any = [1, 2];
Object.defineProperty(arr, 1, { value: 5 });
Object.defineProperty(arr, "extra", { value: "e", enumerable: false });
console.log(arr, arr.extra, Object.getOwnPropertyNames(arr));
function f() {}
Object.defineProperty(f, "name", { value: "renamed" });
console.log(f.name);
const s = Symbol("s");
Object.defineProperty(d, s, { value: "sym", enumerable: true });
console.log(d[s]);
