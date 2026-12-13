// ArraySpeciesCreate through the class cache of plain arrays (rt/tsn2_js.h, REPORT-v2mega round 3): map / filter /
// flatMap on receivers the compiler does not know, warm, then `constructor` and Symbol.species change under them.
const any = (x: unknown): any => x;
class Sub extends Array<number> {}
class Spec extends Array<number> { static get [Symbol.species]() { return Array; } }
function m(a: any) { return a.map((x: any) => x * 2); }
function f(a: any) { return a.filter((x: any) => x % 2); }
function fm(a: any) { return a.flatMap((x: any) => [x, x]); }
const kind = (r: any) => (r instanceof Sub ? "Sub" : r instanceof Spec ? "Spec" : Array.isArray(r) ? "Array" : typeof r) + ":" + (Array.isArray(r) ? r.join("") : JSON.stringify(r));
const recv = (): any[] => [[1, 2, 3], [1.5, 2.5], ["a", "b"], [, 1, , 2], Sub.from([4, 5]), Spec.from([6, 7]), [{ v: 1 }].map(() => 9)];
const show = (tag: string) => { for (let r = 0; r < 3; r++) { const out = recv().map((a) => kind(m(a)) + "/" + kind(f(a)) + "/" + kind(fm(a))); if (r === 2) console.log(tag, out.join(" ")); } };
show("plain");
// an own `constructor` on one array (its class changes: no stale answer)
const own: any = [1, 2, 3];
for (let i = 0; i < 5; i++) m(own);
own.constructor = Sub;
console.log(kind(m(own)), kind(f(own)), kind(m([1, 2, 3])));
own.constructor = undefined;
console.log(kind(m(own)));
own.constructor = { [Symbol.species]: function (n: number) { return { length: n, made: "species" }; } };
console.log(JSON.stringify(m(own)));
// Array.prototype.constructor replaced while the cache is warm
const AP: any = Array.prototype, orig = AP.constructor;
AP.constructor = Sub;
show("proto=Sub");
AP.constructor = { [Symbol.species]: null };
show("species=null");
Object.defineProperty(AP, "constructor", { get() { return orig; }, configurable: true });
show("getter");
Object.defineProperty(AP, "constructor", { value: orig, writable: true, configurable: true, enumerable: false });
show("restored");
// Array[Symbol.species] replaced
const d = Object.getOwnPropertyDescriptor(Array, Symbol.species)!;
Object.defineProperty(Array, Symbol.species, { get() { return Sub; }, configurable: true });
show("Array.species=Sub");
Object.defineProperty(Array, Symbol.species, d);
show("back");
// a prototype swap on a warm array
const sw: any = [3, 4];
for (let i = 0; i < 5; i++) m(sw);
Object.setPrototypeOf(sw, Sub.prototype);
console.log(kind(m(sw)), kind(m([3, 4])));
Object.setPrototypeOf(sw, null);
console.log(kind(Array.prototype.map.call(sw, (x: any) => x + 1)));
