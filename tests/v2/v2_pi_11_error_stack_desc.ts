export {};
// An Error's own `stack` descriptor (Node 24): an accessor pair shared by every error, not enumerable, configurable; its
// getter reads the stack, its setter replaces it
const e = new Error("x");
const d = Object.getOwnPropertyDescriptor(e, "stack")!;
console.log(Object.keys(d), typeof d.get, typeof d.set, d.enumerable, d.configurable, d.value, d.writable);
const t = new TypeError("y");
const dt = Object.getOwnPropertyDescriptor(t, "stack")!;
console.log(d.get === dt.get, d.set === dt.set, JSON.stringify(d.get!.name), d.get!.length);
class E2 extends Error {}
console.log(Object.keys(Object.getOwnPropertyDescriptor(new E2("w"), "stack")!));
const s = d.get!.call(e) as string;
console.log(s.split("\n")[0], s === e.stack);
d.set!.call(e, "replaced");
console.log(e.stack, d.get!.call({}));
