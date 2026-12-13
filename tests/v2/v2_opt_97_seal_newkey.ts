// opt seal: what is protected is the keys a built-in has. A key that a built-in constructor or namespace object neither has
// nor inherits may be added at run time, also where the compiler does not see the write (bluebird: a helper defines
// Error.__BluebirdErrorTypes__); it is read back at run time, enumerated, and stays the program's to change and delete.
export {};
const dyn = (s: string): string => JSON.parse(JSON.stringify(s));
function notEnumerableProp(obj: object, name: string, value: unknown) {
  Object.defineProperty(obj, name, { value, configurable: true, enumerable: false, writable: true });
}
// bluebird js/release/errors.js
const key = "__BluebirdErrorTypes__";
let errorTypes = (Error as any)[key];
console.log("before", errorTypes === undefined, key in Error, (Error as any).__BluebirdErrorTypes__ === undefined);
if (!errorTypes) {
  errorTypes = Object.freeze({ CancellationError: 1, TimeoutError: 2 });
  notEnumerableProp(Error, key, errorTypes);
}
console.log("after", (Error as any)[key] === errorTypes, (Error as any).__BluebirdErrorTypes__.TimeoutError, key in Error, Object.prototype.hasOwnProperty.call(Error, key), Object.getOwnPropertyDescriptor(Error, key)!.enumerable);
// read through what inherits from the constructor: a subclass's static lookup, an object made from the namespace object
class MyErr extends Error {}
function viaSub(): unknown { return (MyErr as any).__BluebirdErrorTypes__; }
console.log(viaSub() === errorTypes, typeof (MyErr as any)[key], (MyErr as any).__BluebirdErrorTypes__ === undefined ? "folded" : "read");
// an existence probe of a key the compiler does not know: false, then true once the program added it
function probe(): string { return (Math as any).sumPrecise ? "has" : "none"; }
console.log(probe(), typeof (Math as any).sumPrecise, "sumPrecise" in Math);
(Math as any)[dyn("sumPrecise")] = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
console.log(probe(), (Math as any).sumPrecise([1, 2, 3]), Object.keys(Math).join(","));
const child = Object.create(Math);
console.log(typeof (Math as any).sumPrecise, (Math as any).sumPrecise === undefined, typeof child.sumPrecise, child.sumPrecise([4, 5]));
// its own key: set again, redefined, deleted, added again
(Math as any)[dyn("sumPrecise")] = 5;
console.log((Math as any).sumPrecise);
Object.defineProperty(Math, dyn("sumPrecise"), { get() { return 6; }, configurable: true, enumerable: true });
console.log((Math as any).sumPrecise, Object.keys(Math).join(","));
console.log(delete (Math as any)[dyn("sumPrecise")], "sumPrecise" in Math, probe());
(Math as any)[dyn("sumPrecise")] = 7;
console.log((Math as any).sumPrecise, Math.max(1, 2), Math.floor(2.5));
// other objects of that kind: a constructor, JSON, Object, a symbol key, Object.assign, Reflect.set
(JSON as any)[dyn("myTag")] = "j";
Object.assign(Object, { [dyn("myHelper")]: () => "h" });
const sym = Symbol("mine");
(Array as any)[sym] = 1;
Reflect.set(Promise, dyn("myFlag"), true);
console.log((JSON as any).myTag, (Object as any).myHelper(), (Array as any)[sym], (Promise as any).myFlag, JSON.stringify({ a: 1 }), Array.isArray([]), Object.keys({ b: 2 }).join());
for (const k in JSON) console.log("in JSON:", k);
