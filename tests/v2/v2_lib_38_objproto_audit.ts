export {};
// Object.prototype own members (names, descriptors, lengths) as in Node; __proto__ get / set; valueOf / toLocaleString
const P: any = Object.prototype;
for (const k of Object.getOwnPropertyNames(P).sort()) {
  const d = Object.getOwnPropertyDescriptor(P, k)!;
  console.log(k, typeof d.value, typeof d.get, typeof d.set, d.enumerable, d.configurable, d.writable, typeof d.value === "function" ? d.value.length + " " + d.value.name : "");
}
console.log(Object.getOwnPropertySymbols(P).length);
const o: any = { a: 1 };
console.log(o.__proto__ === Object.prototype, o.valueOf() === o, o.toLocaleString(), P.isPrototypeOf.call(Object.prototype, o));
o.__proto__ = { hi: 2 };
console.log(o.hi, Object.getPrototypeOf(o).hi);
const n: any = Object.create(null);
console.log(n.__proto__, "__proto__" in n);
