// w-v2v1 2.8: tsn2_to_desc fast path (rt/tsn2_lib2.h) and tsn2_relidx fast path (rt/tsn2_lib.h).

// ---- Part 1: tsn2_to_desc ----
const SYM = Symbol("node.type");
const o1: Record<PropertyKey, unknown> = {};
Object.defineProperty(o1, SYM, { value: "SCALAR" });
Object.defineProperty(o1, "a", { value: 42, writable: true, enumerable: true, configurable: true });
Object.defineProperty(o1, "b", { value: 7 });
let accVal = 10;
Object.defineProperty(o1, "c", { get() { return accVal; }, set(v: number) { accVal = v; }, enumerable: true, configurable: true });
const nullProtoDesc = Object.create(null);
nullProtoDesc.value = 99;
nullProtoDesc.enumerable = true;
Object.defineProperty(o1, "np", nullProtoDesc);
const extraDesc = { get unrelated() { throw new Error("should not run"); }, value: 55, enumerable: true };
Object.defineProperty(o1, "extra", extraDesc);
console.log("fast:", o1[SYM], o1.a, o1.b, o1.c, o1.np, o1.extra, Object.keys(o1).join(","));
o1.c = 25;
console.log("acc:", o1.c, Object.getOwnPropertyDescriptor(o1, "b")!.enumerable, Object.getOwnPropertyDescriptor(o1, "b")!.writable);

// Reflect.defineProperty, Object.defineProperties, Object.create(proto, props)
const o2: Record<string, unknown> = {};
console.log("reflect:", Reflect.defineProperty(o2, "r", { value: 123, enumerable: true }));
Object.defineProperties(o2, { p1: { value: "x", enumerable: true }, p2: { value: "y", enumerable: false } });
const o3 = Object.create({ base: 1 }, { own: { value: 2, enumerable: true } });
console.log("multi:", o2.r, o2.p1, o2.p2, Object.keys(o2).join(","), o3.base, o3.own);

// Error order & validation on fast path
const badDescs: unknown[] = [
  null,
  3,
  "str",
  { set: 123, get: 456 },
  { set: 123 },
  { get() { return 1; }, value: 2 },
  { set() {}, writable: false },
];
for (const bd of badDescs) {
  try {
    Object.defineProperty({}, "x", bd as PropertyDescriptor);
    console.log("no throw");
  } catch (e) {
    console.log("err:", (e as Error).name);
  }
}

// Accessor on descriptor keys (must preserve ECMA-262 order: enumerable, configurable, value, writable, get, set)
const order: string[] = [];
const accDesc = {
  get writable() { order.push("w"); return true; },
  get value() { order.push("v"); return 77; },
  get configurable() { order.push("c"); return false; },
  get enumerable() { order.push("e"); return true; },
};
const oAcc: Record<string, unknown> = {};
Object.defineProperty(oAcc, "k", accDesc);
console.log("accOrder:", order.join(","), oAcc.k, Object.getOwnPropertyDescriptor(oAcc, "k")!.enumerable);

// Throwing getter on descriptor stops subsequent getters
const order2: string[] = [];
try {
  Object.defineProperty({}, "k", {
    get enumerable(): boolean { order2.push("e"); throw new Error("stop"); },
    get value() { order2.push("v"); return 1; },
  });
} catch (e) {
  console.log("throwOrder:", order2.join(","), (e as Error).message);
}

// Dict-mode descriptor (delete makes it a dictionary)
const dictDesc: Record<string, unknown> = { tmp: 1, value: 333, enumerable: true, writable: true };
delete dictDesc.tmp;
const oDict: Record<string, unknown> = {};
Object.defineProperty(oDict, "d", dictDesc);
console.log("dict:", oDict.d, Object.keys(oDict).join(","));

// Custom prototype inheriting descriptor keys
const customProto = { enumerable: true, value: 888 };
const inhDesc = Object.create(customProto);
inhDesc.writable = true;
const oInh: Record<string, unknown> = {};
Object.defineProperty(oInh, "i", inhDesc);
console.log("inh:", oInh.i, Object.getOwnPropertyDescriptor(oInh, "i")!.enumerable, Object.getOwnPropertyDescriptor(oInh, "i")!.writable);

// Non-plain object descriptor (Array and Proxy)
const arrDesc = [1] as unknown as Record<string, unknown>;
arrDesc.value = 444;
arrDesc.enumerable = true;
const oArr: Record<string, unknown> = {};
Object.defineProperty(oArr, "a", arrDesc);
const pxDesc = new Proxy({ value: 555, enumerable: true }, {});
Object.defineProperty(oArr, "p", pxDesc);
console.log("nonplain:", oArr.a, oArr.p, Object.keys(oArr).join(","));

// Object.prototype mutation invalidating tsn2_proto_epoch cache
const oProto: Record<string, unknown> = {};
Object.defineProperty(oProto, "before", { value: 1 });
(Object.prototype as Record<string, unknown>).enumerable = true;
Object.defineProperty(oProto, "during", { value: 2 });
delete (Object.prototype as Record<string, unknown>).enumerable;
Object.defineProperty(oProto, "after", { value: 3 });
console.log("protoMut:", Object.keys(oProto).join(","), oProto.before, oProto.during, oProto.after);

// ---- Part 2: tsn2_relidx ----
const s = "abcdef";
const idxs: unknown[] = [
  0, -0, 1, 2, 5, 6, 7, 100,
  0.1, 1.9, 5.9, 6.1, 6.9,
  -0.1, -0.5, -0.999, -1, -1.1, -1.9, -5, -5.9, -6, -6.5, -100,
  NaN, Infinity, -Infinity, 1e20, -1e20, 4503599627370496, -4503599627370496,
  undefined, null, true, false, "2", "-2", "abc",
  { valueOf() { return 2; } }, { valueOf() { return -1; } },
];
const strOut: string[] = [];
for (const a of idxs) {
  strOut.push(s.slice(a as number));
  strOut.push(s.slice(1, a as number));
  strOut.push("".slice(a as number, a as number));
}
console.log("strSlice:", strOut.join("|"));

const arr = [10, 20, 30, 40, 50];
const arrOut: string[] = [];
for (const a of idxs) {
  arrOut.push(arr.slice(a as number).join(","));
  arrOut.push(arr.slice(0, a as number).join(","));
}
console.log("arrSlice:", arrOut.join("|"));

// Also splice & fill (use tsn2_relidx too)
const sp = [1, 2, 3, 4, 5];
console.log("splice:", sp.splice(-0.5 as number, 2, 9).join(","), "->", sp.join(","));
const fl = [1, 2, 3, 4, 5];
console.log("fill:", fl.fill(0, -0.9 as number, 2.9).join(","));
