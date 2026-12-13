// Object.freeze / Object.seal / Object.preventExtensions of a function: its virtual `name` / `length` and its `prototype`
export {};
function add1(x: number): number { return x + 1; }
const f = Object.freeze(add1);
console.log("same", f === add1, "call", f(1), "len", f.length, "name", f.name);
console.log("frozen", Object.isFrozen(f), "sealed", Object.isSealed(f), "extensible", Object.isExtensible(f));
const dn = Object.getOwnPropertyDescriptor(f, "name");
console.log("name desc", dn?.value, dn?.writable, dn?.enumerable, dn?.configurable);
const dl = Object.getOwnPropertyDescriptor(f, "length");
console.log("length desc", dl?.value, dl?.writable, dl?.enumerable, dl?.configurable);
const dp = Object.getOwnPropertyDescriptor(f, "prototype");
console.log("prototype desc", typeof dp?.value, dp?.writable, dp?.enumerable, dp?.configurable);
console.log("own keys", Object.getOwnPropertyNames(f).join(","));
try { Object.defineProperty(f, "name", { value: "z" }); console.log("redefine name ok"); } catch (e) { console.log("redefine name:", (e as Error).message); }
try { Object.defineProperty(f, "length", { value: 2 }); console.log("redefine length ok"); } catch (e) { console.log("redefine length:", (e as Error).message); }
try { Object.defineProperty(f, "prototype", { value: 1 }); console.log("prototype ok"); } catch (e) { console.log("prototype:", (e as Error).message); }

// seal an arrow function (no prototype): both virtual keys become non-configurable, so it is frozen as well
const arrow = (a: number, b: number) => a + b;
Object.seal(arrow);
console.log("arrow", Object.isSealed(arrow), Object.isFrozen(arrow), arrow.length, arrow.name);
console.log("arrow len conf", Object.getOwnPropertyDescriptor(arrow, "length")?.configurable);
try { Object.defineProperty(arrow, "length", { value: 2 }); console.log("arrow same length ok"); } catch (e) { console.log("arrow same length:", (e as Error).message); }
try { Object.defineProperty(arrow, "length", { value: 3 }); console.log("arrow redefine ok"); } catch (e) { console.log("arrow redefine:", (e as Error).message); }

// preventExtensions alone: the virtual keys stay configurable, so it is neither sealed nor frozen
const pf = (x: number) => x;
Object.preventExtensions(pf);
console.log("prevent", Object.isExtensible(pf), Object.isSealed(pf), Object.isFrozen(pf));
console.log("prevent name conf", Object.getOwnPropertyDescriptor(pf, "name")?.configurable);

// a sealed (not frozen) ordinary function keeps a writable prototype, so it is not frozen
const sf = Object.seal(add1);
console.log("seal fn", Object.isSealed(sf), Object.isFrozen(sf));

// a frozen callable object with properties (the shape @noble/curves builds): still callable, properties read back
type Callable = { (m: number): number; blockLen: number };
const h = Object.assign((m: number) => m * 3, { blockLen: 64 }) as Callable;
const hf = Object.freeze(h);
console.log("callable", hf === h, hf(5), hf.blockLen, Object.isFrozen(hf));

// Object.freeze on a class constructor: the class prototype is not touched
class Point { x = 1; constructor() { this.x = 2; } }
const P = Object.freeze(Point);
console.log("class", Object.isFrozen(P), new P().x);
