// tsn-opt: -seal,-pin
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// (this test replaces built-ins in ways the solve cannot follow: pinned, they would stop the program; src/pins.rs)
// writes to unknown receivers that the built-in facts must see (predict_inh.rs): typed arrays in the program, and
// Math, Object.prototype, globals changed through defineProperty / Reflect.set / computed keys
const u = new Uint8Array(8);
for (let i = 0; i < u.length; i++) u[i] = i * 3;
const pick = (o: any, k: any) => o[k];
const put = (o: any, k: any, v: any) => { o[k] = v; };
console.log(Math.max(u[1], u[2]), Math.min(1, 2), "abc".charCodeAt(1));
// a parameter key: every direct call passes a constant
function def(o: object, k: string, v: unknown) { Object.defineProperty(o, k, { value: v, writable: true, configurable: true }); }
def(pick(globalThis, "Math"), "max", (a: number, b: number) => a * 100 + b);
console.log(Math.max(1, 2), Math.min(3, 4));
def(pick(globalThis, "Object").prototype, "zz", 7);
console.log(({} as any).zz, ([] as any).zz);
// number keys on Object.prototype: array holes read them
put(pick(globalThis, "Object").prototype, 1, "proto1");
const holes: any[] = [0, , 2];
console.log(holes[1], 1 in holes);
// n + x keys
put(pick(globalThis, "Object").prototype, 2 + "x", "two-x");
console.log(({} as any)["2x"]);
// a symbol key
put(pick(globalThis, "Object").prototype, Symbol.toStringTag, "Tagged");
console.log(Object.prototype.toString.call({}));
// Reflect.set on Math with a key from data
const keys = JSON.parse('["min"]');
Reflect.set(Math, keys[0], () => -1);
console.log(Math.min(5, 6));
// a getter defined with a known key: the receiver is seen
Object.defineProperty(Object.prototype, "gg", { get() { return typeof this; }, configurable: true });
console.log(({} as any).gg, (u as any).gg);
// Map.prototype.set is no definer
const m = new Map<string, number>();
m.set("a", 1);
u.set([9, 9], 2);
console.log(m.get("a"), u.join(","));
